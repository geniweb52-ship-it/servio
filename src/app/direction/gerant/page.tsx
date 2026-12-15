"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, type ReactNode } from "react";
import {
  AlertTriangle, ArrowLeft, Banknote, BookOpen, Boxes, ChefHat, ChevronRight, ClipboardList, CreditCard,
  LayoutGrid, Monitor, MoreHorizontal, QrCode, Receipt, Settings, Timer, Users,
} from "lucide-react";
import { Logo } from "@/components/ui";
import { OrderNo, OrderTicket, Ticket } from "@/components/servio/ticket";
import { isActive, isLate } from "@/lib/domain/orders";
import { byHour, byPayment, todayStats, topDishes } from "@/lib/domain/stats";
import { dishCapacity, stockLevel, unitLabel } from "@/lib/domain/stock";
import { useHydrated, useNow } from "@/lib/hooks";
import { useServio } from "@/lib/store/restaurant";
import type { PaymentMethod } from "@/lib/types";
import { cn, fcfa, minutesSince, num } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Écran représentatif — Gérant · « Le service du jour »               */
/* ------------------------------------------------------------------ */

export default function ManagerProposal() {
  const hydrated = useHydrated();
  return (
    <div className="min-h-dvh bg-canvas">
      <ProposalStrip />
      <div className="lg:grid lg:grid-cols-[232px_1fr]">
        <Sidebar />
        <div className="min-w-0 pb-24 lg:pb-12">{hydrated ? <Service /> : <Loading />}</div>
      </div>
      <BottomNav />
    </div>
  );
}

function ProposalStrip() {
  return (
    <div className="flex items-center justify-between gap-3 bg-ink px-4 py-2 text-[12px] text-white/70">
      <Link href="/direction" className="inline-flex items-center gap-1.5 font-medium text-white hover:text-brand"><ArrowLeft size={14} /> Direction artistique</Link>
      <span className="truncate">Proposition · données de démonstration</span>
    </div>
  );
}

/* ---------- Navigation ---------- */

const NAV = [
  { icon: LayoutGrid, label: "Service", active: true },
  { icon: ClipboardList, label: "Commandes", badge: 3 },
  { icon: Boxes, label: "Stock", alert: true },
  { icon: BookOpen, label: "Carte & recettes" },
  { icon: QrCode, label: "Tables & QR" },
  { icon: Receipt, label: "Rapports" },
  { icon: Users, label: "Équipe" },
  { icon: Settings, label: "Paramètres" },
];

function Sidebar() {
  const name = useServio((s) => s.restaurant.name);
  return (
    <aside className="sticky top-0 hidden h-dvh flex-col bg-navy px-3 py-5 text-white lg:flex">
      <div className="px-2"><Logo dark size="sm" /></div>
      <div className="mt-6 border-y border-white/10 px-2 py-3">
        <p className="text-[11px] text-white/45">Restaurant</p>
        <p className="truncate text-[14px] font-semibold">{name || "—"}</p>
      </div>
      <nav className="mt-3 space-y-0.5">
        {NAV.map((n) => (
          <a key={n.label} href="#" className={cn(
            "relative flex h-10 items-center gap-3 rounded-md px-2 text-[14px] transition-colors",
            n.active ? "bg-white/[0.08] font-semibold text-white before:absolute before:-left-3 before:h-5 before:w-[3px] before:rounded-r before:bg-brand" : "text-white/65 hover:text-white",
          )}>
            <n.icon size={18} strokeWidth={1.75} />
            <span className="flex-1">{n.label}</span>
            {n.badge && <span className="font-mono text-[12px] font-bold text-brand">{n.badge}</span>}
            {n.alert && <span className="h-1.5 w-1.5 rounded-full bg-brand" />}
          </a>
        ))}
      </nav>
      <div className="mt-auto space-y-1 border-t border-white/10 pt-3">
        <a href="/caisse" className="flex h-10 items-center gap-3 rounded-md px-2 text-[14px] text-white/75 hover:text-white"><Monitor size={18} strokeWidth={1.75} /> Ouvrir la caisse</a>
        <a href="/cuisine" className="flex h-10 items-center gap-3 rounded-md px-2 text-[14px] text-white/75 hover:text-white"><ChefHat size={18} strokeWidth={1.75} /> Écran cuisine</a>
      </div>
    </aside>
  );
}

function BottomNav() {
  const items = [NAV[0], NAV[1], NAV[2], NAV[3]];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden" aria-label="Navigation">
      <div className="grid grid-cols-5">
        {[...items, { icon: MoreHorizontal, label: "Plus" }].map((n) => {
          const active = "active" in n && n.active;
          return (
            <a key={n.label} href="#" className={cn("relative flex h-[60px] flex-col items-center justify-center gap-1 text-[11px]", active ? "font-semibold text-navy" : "text-muted")}>
              {active && <span className="absolute top-0 h-[3px] w-8 rounded-b bg-brand" />}
              <span className="relative">
                <n.icon size={21} strokeWidth={active ? 2 : 1.75} />
                {"badge" in n && n.badge && <span className="absolute -right-2.5 -top-1.5 min-w-4 rounded-full bg-brand px-1 font-mono text-[10px] font-bold leading-4 text-white">{n.badge}</span>}
              </span>
              {n.label === "Carte & recettes" ? "Carte" : n.label}
            </a>
          );
        })}
      </div>
    </nav>
  );
}

/* ---------- Le service ---------- */

function Service() {
  useNow(30_000);
  const router = useRouter();
  const { orders, stock, dishes, restaurant } = useServio();

  const data = useMemo(() => {
    const t = todayStats(orders);
    const active = orders.filter(isActive).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    const late = active.filter((o) => isLate(o, restaurant.lateAfterMinutes));
    const toCollect = t.orders.filter((o) => !o.paid && o.status !== "annulee");
    const collected = t.orders.filter((o) => o.paid).reduce((s, o) => s + o.total, 0);
    const alerts = stock
      .filter((s) => stockLevel(s) !== "ok")
      .map((s) => {
        const impacted = dishes
          .filter((d) => d.recipe.some((r) => r.stockItemId === s.id))
          .map((d) => ({ dish: d, cap: dishCapacity(d, stock) }))
          .sort((a, b) => a.cap - b.cap)[0];
        return { item: s, level: stockLevel(s), impacted };
      })
      .sort((a, b) => (a.level === "rupture" ? -1 : 0) - (b.level === "rupture" ? -1 : 0));
    return {
      t, active, late, toCollect, collected, alerts,
      due: toCollect.reduce((s, o) => s + o.total, 0),
      hours: byHour(t.orders, 8, 23),
      pay: byPayment(t.orders),
      top: topDishes(t.orders, 5),
    };
  }, [orders, stock, dishes, restaurant.lateAfterMinutes]);

  const now = new Date();
  const service = now.getHours() < 16 ? "Service du midi" : "Service du soir";
  const day = now.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });

  return (
    <main className="mx-auto max-w-[1180px] px-4 pt-5 sm:px-6 lg:px-10 lg:pt-9">
      {/* En-tête */}
      <header className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-[13px] text-muted first-letter:uppercase">{day} · {service}</p>
          <h1 className="mt-0.5 truncate font-display text-[26px] font-bold tracking-[-0.02em] text-navy lg:text-[30px]">{restaurant.name}</h1>
        </div>
        <span className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-[12px] font-semibold", restaurant.isOpen ? "bg-ok-50 text-ok" : "bg-line-2 text-muted")}>
          <span className={cn("h-1.5 w-1.5 rounded-full", restaurant.isOpen ? "bg-ok" : "bg-subtle")} /> {restaurant.isOpen ? "Ouvert" : "Fermé"}
        </span>
      </header>

      <div className="mt-5 grid grid-cols-1 gap-6 lg:mt-7 lg:grid-cols-[1.25fr_1fr] lg:gap-8">
        {/* Ticket de caisse du jour */}
        <Ticket className="animate-in">
          <div className="px-5 pb-5 pt-4 sm:px-6">
            <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.08em] text-muted">
              <span>Caisse du jour</span>
              <span className="tabular">{now.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}</span>
            </div>
            <p className="mt-3 font-display text-[40px] font-bold leading-none tracking-[-0.03em] text-navy tabular sm:text-[46px]">{fcfa(data.collected)}</p>
            <p className="mt-2 text-[14px] text-ink-2">
              encaissés{data.due > 0 && <> · <span className="font-semibold text-brand-700">{fcfa(data.due)}</span> à encaisser</>}
            </p>

            <HourStrip hours={data.hours} />

            <div className="cut-line mt-5" />
            <dl className="mt-4 grid grid-cols-3 divide-x divide-line">
              <Figure label="Commandes" value={num(data.t.count)} />
              <Figure label="Panier moyen" value={fcfa(Math.round(data.t.average))} />
              <Figure label="En cours" value={num(data.active.length)} accent={data.late.length > 0 ? `${data.late.length} en retard` : undefined} />
            </dl>
          </div>
        </Ticket>

        {/* À surveiller */}
        <section aria-labelledby="watch">
          <SectionTitle id="watch" title="À surveiller" count={data.late.length + data.alerts.length + (data.toCollect.length ? 1 : 0)} />
          <ul className="mt-3 divide-y divide-line overflow-hidden rounded-[10px] bg-white">
            {data.late.map((o) => (
              <WatchRow key={o.id} tone="bad" icon={<Timer size={17} />} onClick={() => router.push("/dashboard/commandes")}
                title={<>Commande <OrderNo n={o.number} className="text-[13.5px]" /> attend</>}
                meta={o.tableName ?? "Comptoir"} value={`${minutesSince(o.createdAt)} min`} />
            ))}
            {data.toCollect.length > 0 && (
              <WatchRow tone="brand" icon={<Banknote size={17} />} onClick={() => router.push("/caisse")}
                title={`${data.toCollect.length} commande${data.toCollect.length > 1 ? "s" : ""} à encaisser`}
                meta="Caisse" value={fcfa(data.due)} />
            )}
            {data.alerts.slice(0, 4).map(({ item, level, impacted }) => (
              <WatchRow key={item.id} tone={level === "rupture" ? "bad" : "warn"} icon={<AlertTriangle size={17} />} onClick={() => router.push("/dashboard/stock")}
                title={`${item.name} : ${level === "rupture" ? "rupture" : "stock bas"}`}
                meta={impacted ? (impacted.cap > 0 ? `Encore ${impacted.cap} ${impacted.dish.name} possible${impacted.cap > 1 ? "s" : ""}` : `${impacted.dish.name} indisponible`) : "Aucun plat concerné"}
                value={`${num(item.quantity)} ${unitLabel(item.unit, item.quantity)}`} />
            ))}
            {data.late.length + data.alerts.length + data.toCollect.length === 0 && (
              <li className="px-4 py-6 text-center text-[14px] text-muted">Rien à signaler. Bon service !</li>
            )}
          </ul>
        </section>
      </div>

      {/* Le rail */}
      <section aria-labelledby="rail" className="mt-9">
        <div className="flex items-baseline justify-between gap-3">
          <SectionTitle id="rail" title="En ce moment" count={data.active.length} />
          <Link href="/dashboard/commandes" className="inline-flex items-center gap-0.5 text-[13px] font-semibold text-navy hover:text-brand-700">Toutes <ChevronRight size={15} /></Link>
        </div>
        <RailCounts active={data.active} />
        {data.active.length === 0 ? (
          <p className="mt-4 rounded-[10px] bg-white px-4 py-8 text-center text-[14px] text-muted">Aucune commande en cours.</p>
        ) : (
          <div className="relative mt-4">
            {/* La barre du rail, d'où pendent les tickets */}
            <div className="absolute inset-x-0 top-0 h-[3px] rounded-full bg-navy/85" />
            <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-3 pt-[3px] sm:-mx-6 sm:px-6 lg:mx-0 lg:px-0">
              {data.active.map((o, i) => (
                <OrderTicket
                  key={o.id} order={o} minutes={minutesSince(o.createdAt)} late={isLate(o, restaurant.lateAfterMinutes)}
                  onClick={() => router.push("/dashboard/commandes")}
                  className="w-[232px] shrink-0 snap-start animate-rail-in"
                  style={{ animationDelay: `${i * 40}ms` }}
                />
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Ce qui part · Encaissements */}
      <div className="mt-9 grid grid-cols-1 gap-8 lg:grid-cols-[1.25fr_1fr]">
        <section aria-labelledby="top">
          <SectionTitle id="top" title="Ce qui part aujourd'hui" />
          <ol className="mt-3 rounded-[10px] bg-white px-4 py-1">
            {data.top.map((d, i) => (
              <li key={d.dishId} className="flex items-center gap-3 border-b border-line py-3 last:border-0">
                <span className="w-6 font-mono text-[12px] font-bold text-subtle">{String(i + 1).padStart(2, "0")}</span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="truncate text-[14.5px] font-medium text-ink">{d.name}</p>
                    <p className="shrink-0 font-mono text-[13px] font-bold tabular text-ink">{d.quantity}</p>
                  </div>
                  <div className="mt-1.5 h-[3px] rounded-full bg-line-2">
                    <div className={cn("h-full rounded-full", i === 0 ? "bg-brand" : "bg-navy/70")} style={{ width: `${(d.quantity / (data.top[0]?.quantity || 1)) * 100}%` }} />
                  </div>
                </div>
              </li>
            ))}
            {data.top.length === 0 && <li className="py-6 text-center text-[14px] text-muted">Aucune vente pour l&apos;instant.</li>}
          </ol>
        </section>

        <section aria-labelledby="pay">
          <SectionTitle id="pay" title="Encaissé par moyen" />
          <Payments pay={data.pay} />
        </section>
      </div>
    </main>
  );
}

/* ---------- Pièces ---------- */

function SectionTitle({ id, title, count }: { id: string; title: string; count?: number }) {
  return (
    <h2 id={id} className="flex items-baseline gap-2 font-display text-[17px] font-bold text-navy">
      {title}
      {count !== undefined && count > 0 && <span className="font-mono text-[13px] font-bold text-muted">{count}</span>}
    </h2>
  );
}

function Figure({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <div className="px-3 first:pl-0 last:pr-0">
      <dt className="text-[12px] text-muted">{label}</dt>
      <dd className="mt-1 font-mono text-[15px] font-bold tabular text-ink sm:text-[16px]">{value}</dd>
      {accent && <dd className="mt-0.5 text-[11.5px] font-semibold text-bad">{accent}</dd>}
    </div>
  );
}

/** Le service heure par heure : une barre par heure, l'heure en cours en orange, l'avenir en pointillés. */
function HourStrip({ hours }: { hours: { hour: number; revenue: number }[] }) {
  const now = new Date().getHours();
  const max = Math.max(...hours.map((h) => h.revenue), 1);
  return (
    <div className="mt-5" aria-label="Ventes par heure">
      <div className="flex h-14 items-end gap-[3px]">
        {hours.map((h) => (
          <div key={h.hour} className="group relative flex h-full flex-1 items-end" title={`${h.hour}h · ${fcfa(h.revenue)}`}>
            {h.hour > now ? (
              <div className="h-full w-full border-b border-dashed border-line" />
            ) : (
              <div className={cn("w-full rounded-t-[2px] transition-colors", h.hour === now ? "bg-brand" : "bg-navy/75 group-hover:bg-navy")} style={{ height: `${Math.max(4, (h.revenue / max) * 100)}%` }} />
            )}
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between font-mono text-[10.5px] text-subtle">
        <span>8h</span><span>12h</span><span>16h</span><span>20h</span><span>23h</span>
      </div>
    </div>
  );
}

function RailCounts({ active }: { active: { status: string }[] }) {
  const c = (s: string) => active.filter((o) => o.status === s).length;
  const items = [
    { label: "nouvelles", n: c("nouvelle"), dot: "bg-brand" },
    { label: "en cuisine", n: c("preparation"), dot: "bg-navy" },
    { label: "prêtes", n: c("prete"), dot: "bg-ok" },
  ];
  return (
    <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted">
      {items.map((i) => (
        <span key={i.label} className="inline-flex items-center gap-1.5"><span className={cn("h-2 w-2 rounded-full", i.dot)} /><b className="font-mono font-bold text-ink">{i.n}</b> {i.label}</span>
      ))}
    </p>
  );
}

function WatchRow({ tone, icon, title, meta, value, onClick }: { tone: "bad" | "warn" | "brand"; icon: ReactNode; title: ReactNode; meta: string; value: string; onClick: () => void }) {
  const color = tone === "bad" ? "text-bad" : tone === "warn" ? "text-warn" : "text-brand-700";
  return (
    <li>
      <button type="button" onClick={onClick} className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors hover:bg-canvas active:bg-line-2">
        <span className={cn("shrink-0", color)}>{icon}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[14px] font-medium text-ink">{title}</span>
          <span className="block truncate text-[12.5px] text-muted">{meta}</span>
        </span>
        <span className={cn("shrink-0 font-mono text-[13px] font-bold tabular", color)}>{value}</span>
        <ChevronRight size={16} className="shrink-0 text-subtle" />
      </button>
    </li>
  );
}

const PAY_META: Record<PaymentMethod, { label: string; color: string; icon: ReactNode }> = {
  wave: { label: "Wave", color: "#1dc3f2", icon: <span className="font-mono text-[11px] font-black">W</span> },
  orange_money: { label: "Orange Money", color: "#ff7900", icon: <span className="font-mono text-[10px] font-black">OM</span> },
  especes: { label: "Espèces", color: "#12a150", icon: <Banknote size={15} /> },
  carte: { label: "Carte", color: "#10264f", icon: <CreditCard size={15} /> },
};

function Payments({ pay }: { pay: Record<PaymentMethod, number> }) {
  const entries = (Object.keys(PAY_META) as PaymentMethod[]).map((k) => ({ k, v: pay[k] }));
  const total = entries.reduce((s, e) => s + e.v, 0);
  return (
    <div className="mt-3 rounded-[10px] bg-white p-4">
      <div className="flex h-2.5 gap-[2px] overflow-hidden rounded-full bg-line-2">
        {total > 0 && entries.filter((e) => e.v > 0).map((e) => (
          <div key={e.k} style={{ width: `${(e.v / total) * 100}%`, background: PAY_META[e.k].color }} />
        ))}
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
        {entries.map((e) => (
          <li key={e.k} className="flex items-center gap-2.5">
            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md text-white" style={{ background: PAY_META[e.k].color }}>{PAY_META[e.k].icon}</span>
            <span className="min-w-0">
              <span className="block truncate text-[12.5px] text-muted">{PAY_META[e.k].label}</span>
              <span className="block font-mono text-[13.5px] font-bold tabular text-ink">{fcfa(e.v)}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Loading() {
  return (
    <div className="mx-auto max-w-[1180px] space-y-6 px-4 pt-5 sm:px-6 lg:px-10 lg:pt-9">
      <div className="skeleton h-12 w-64 rounded-md" />
      <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr]">
        <div className="skeleton h-72 rounded-[10px]" />
        <div className="skeleton h-72 rounded-[10px]" />
      </div>
      <div className="skeleton h-48 rounded-[10px]" />
    </div>
  );
}
