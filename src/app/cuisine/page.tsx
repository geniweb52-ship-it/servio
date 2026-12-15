"use client";

import { useEffect, useState } from "react";
import { Bell, Check, ChefHat, Clock, Maximize, Minimize, RotateCcw, StickyNote, Volume2, VolumeX } from "lucide-react";
import { FocusShell } from "@/components/layout/focus-shell";
import { channelMeta } from "@/components/orders/meta";
import { Segmented, toast } from "@/components/ui";
import { errorMessage } from "@/lib/api/client";
import { elapsedMinutes } from "@/lib/domain/orders";
import { useNewOrders, useNow } from "@/lib/hooks";
import { usePrefs } from "@/lib/prefs";
import { useRealtime } from "@/lib/realtime";
import { setOrderStatus } from "@/lib/services/orders";
import { useServio } from "@/lib/store/restaurant";
import type { Order, OrderStatus } from "@/lib/types";
import { channelLabel, clock, cn, minutesSince, orderOrigin } from "@/lib/utils";

const COLUMNS: { status: OrderStatus; title: string; accent: string; empty: string }[] = [
  { status: "nouvelle", title: "Nouvelles", accent: "bg-brand", empty: "En attente de commandes…" },
  { status: "preparation", title: "En préparation", accent: "bg-[#4f86e8]", empty: "Rien sur le feu." },
  { status: "prete", title: "Prêtes", accent: "bg-ok", empty: "Aucune commande à servir." },
];

export default function KitchenPage() {
  useRealtime();
  useNow(15_000);
  const orders = useServio((s) => s.orders);
  const lateAfter = useServio((s) => s.restaurant.lateAfterMinutes);
  const { soundEnabled, set } = usePrefs();
  const [mobileCol, setMobileCol] = useState<OrderStatus>("nouvelle");
  const [fullscreen, setFullscreen] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);

  useNewOrders((o) => {
    setFlash(o.id);
    setTimeout(() => setFlash((f) => (f === o.id ? null : f)), 4000);
  });

  useEffect(() => {
    const h = () => setFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", h);
    return () => document.removeEventListener("fullscreenchange", h);
  }, []);

  const list = (s: OrderStatus) => orders.filter((o) => o.status === s).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const late = orders.filter((o) => (o.status === "nouvelle" || o.status === "preparation") && elapsedMinutes(o) >= lateAfter).length;

  return (
    <FocusShell
      dark
      title="Cuisine"
      icon={<ChefHat size={17} />}
      center={
        <div className="lg:hidden">
          <Segmented full value={mobileCol} onChange={setMobileCol} options={COLUMNS.map((c) => ({ value: c.status, label: c.title, count: list(c.status).length }))} />
        </div>
      }
      right={<>
        {late > 0 && <span className="hidden items-center gap-1.5 rounded-full bg-bad px-3 py-1.5 text-xs font-bold text-white sm:inline-flex animate-pulse"><Clock size={13} /> {late} en retard</span>}
        <LiveClock />
        <button onClick={() => set({ soundEnabled: !soundEnabled })} className="grid h-10 w-10 place-items-center rounded-xl text-white/70 hover:bg-white/10 hover:text-white" aria-label={soundEnabled ? "Couper le son" : "Activer le son"} title={soundEnabled ? "Son activé" : "Son coupé"}>
          {soundEnabled ? <Volume2 size={19} /> : <VolumeX size={19} />}
        </button>
        <button onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())} className="hidden h-10 w-10 place-items-center rounded-xl text-white/70 hover:bg-white/10 hover:text-white sm:grid" aria-label="Plein écran">
          {fullscreen ? <Minimize size={19} /> : <Maximize size={19} />}
        </button>
      </>}
    >
      <div className="grid min-h-0 flex-1 gap-3 p-3 sm:p-4 lg:grid-cols-3">
        {COLUMNS.map((col) => {
          const items = list(col.status);
          return (
            <section key={col.status} className={cn("min-h-0 flex-col rounded-3xl bg-white/[0.04] p-2.5 lg:flex", mobileCol === col.status ? "flex" : "hidden")}>
              <header className="flex items-center gap-2.5 px-2 pb-3 pt-1.5 text-white">
                <span className={cn("h-3 w-3 rounded-full", col.accent)} />
                <h2 className="font-display text-lg font-extrabold">{col.title}</h2>
                <span className="ml-auto grid h-8 min-w-8 place-items-center rounded-full bg-white/10 px-2.5 text-sm font-bold tabular">{items.length}</span>
              </header>
              <div className="thin-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto pr-0.5 lg:max-h-[calc(100dvh-9.5rem)]">
                {items.length === 0 && <p className="rounded-2xl border-2 border-dashed border-white/10 px-4 py-16 text-center text-white/40">{col.empty}</p>}
                {items.map((o) => <KitchenTicket key={o.id} order={o} lateAfter={lateAfter} flash={flash === o.id} />)}
              </div>
            </section>
          );
        })}
      </div>
    </FocusShell>
  );
}

function LiveClock() {
  const now = useNow(10_000);
  return <span className="hidden px-2 font-display text-lg font-extrabold tabular text-white sm:block">{new Date(now).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}</span>;
}

function KitchenTicket({ order: o, lateAfter, flash }: { order: Order; lateAfter: number; flash: boolean }) {
  const [busy, setBusy] = useState(false);
  const mins = elapsedMinutes(o);
  const active = o.status === "nouvelle" || o.status === "preparation";
  const late = active && mins >= lateAfter;
  const warn = active && !late && mins >= lateAfter * 0.6;
  const M = channelMeta[o.channel];

  const go = async (status: OrderStatus) => {
    setBusy(true);
    try { await setOrderStatus(o.id, status); }
    catch (e) { toast.error("Action impossible", { text: errorMessage(e) }); }
    finally { setBusy(false); }
  };

  return (
    <article className={cn(
      "overflow-hidden rounded-2xl bg-surface text-ink shadow-pop transition animate-in",
      late && "ring-4 ring-bad", warn && "ring-4 ring-warn/70", flash && "ring-4 ring-brand animate-pulse-ring",
    )}>
      <div className={cn("flex items-center gap-3 px-4 py-3", late ? "bg-bad text-white" : o.status === "prete" ? "bg-ok-50" : "bg-canvas")}>
        <span className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-xl", late ? "bg-white/20 text-white" : M.cls)}><M.icon size={21} /></span>
        <div className="min-w-0 flex-1">
          <p className="font-display text-2xl font-extrabold leading-none tabular">#{o.number}</p>
          <p className={cn("mt-1 truncate text-sm font-bold", late ? "text-white/90" : "text-ink-2")}>{orderOrigin(o)}{o.tableName ? "" : o.customerName ? ` · ${o.customerName}` : ""}</p>
        </div>
        <div className="text-right">
          <p className={cn("flex items-center justify-end gap-1 font-display text-xl font-extrabold tabular", late ? "text-white" : warn ? "text-warn" : "text-ink")}>
            <Clock size={16} /> {o.status === "prete" && o.readyAt ? minutesSince(o.readyAt) : mins}<span className="text-sm">min</span>
          </p>
          <p className={cn("text-xs", late ? "text-white/80" : "text-muted")}>{o.status === "prete" ? "prête depuis" : `reçue à ${clock(o.createdAt)}`}</p>
        </div>
      </div>

      <ul className="space-y-1.5 px-4 py-3.5">
        {o.items.map((i, k) => (
          <li key={k} className="flex items-start gap-3">
            <span className="grid h-8 min-w-8 place-items-center rounded-lg bg-navy px-1.5 font-display text-base font-extrabold text-white tabular">{i.quantity}</span>
            <div className="pt-0.5">
              <p className="text-[17px] font-bold leading-tight">{i.name}</p>
              {i.note && <p className="mt-0.5 text-sm font-bold text-brand-700">⚠ {i.note}</p>}
            </div>
          </li>
        ))}
      </ul>
      {o.note && (
        <p className="mx-4 mb-3 flex gap-2 rounded-xl bg-warn-50 px-3 py-2 text-sm font-bold text-warn"><StickyNote size={16} className="mt-0.5 shrink-0" /> {o.note}</p>
      )}

      <div className="border-t border-line p-3">
        {o.status === "nouvelle" && (
          <button disabled={busy} onClick={() => go("preparation")} className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-brand text-lg font-extrabold text-white shadow-brand transition active:scale-[0.98] disabled:opacity-60">
            <Bell size={20} /> Accepter
          </button>
        )}
        {o.status === "preparation" && (
          <button disabled={busy} onClick={() => go("prete")} className="flex h-14 w-full items-center justify-center gap-2 rounded-xl bg-ok text-lg font-extrabold text-white transition active:scale-[0.98] disabled:opacity-60">
            <Check size={22} strokeWidth={3} /> Prête
          </button>
        )}
        {o.status === "prete" && (
          <div className="flex items-center gap-2">
            <p className="flex-1 text-sm font-semibold text-ok">En attente de service · {channelLabel[o.channel]}</p>
            <button disabled={busy} onClick={() => go("preparation")} className="flex h-11 items-center gap-1.5 rounded-xl border border-line px-3 text-sm font-semibold text-ink-2 hover:bg-line-2" aria-label="Remettre en préparation">
              <RotateCcw size={15} /> Rappeler
            </button>
          </div>
        )}
      </div>
    </article>
  );
}
