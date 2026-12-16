"use client";

import { useState } from "react";
import { Check, ChefHat, Clock, MapPin, Phone, StickyNote, X } from "lucide-react";
import { Badge, Button, confirm, toast } from "@/components/ui";
import { errorMessage } from "@/lib/api/client";
import { elapsedMinutes, finishLabel, isLate } from "@/lib/domain/orders";
import { payOrder, setOrderStatus } from "@/lib/services/orders";
import { useServio } from "@/lib/store/restaurant";
import type { Order } from "@/lib/types";
import { clock, cn, fcfa, orderOrigin, paymentLabel } from "@/lib/utils";
import { ChannelIcon } from "./meta";
import { PaymentModal } from "./payment-modal";

/** Actions de cycle de vie d'une commande (partagées entre gestion et caisse). */
export function useOrderActions(o: Order) {
  const [payOpen, setPayOpen] = useState(false);
  const run = async (fn: () => Promise<unknown>, ok?: string) => {
    try { await fn(); if (ok) toast.success(ok); } catch (e) { toast.error("Action impossible", { text: errorMessage(e) }); }
  };
  return {
    payOpen, setPayOpen,
    accept: () => run(() => setOrderStatus(o.id, "preparation"), `Commande #${o.number} acceptée`),
    ready: () => run(() => setOrderStatus(o.id, "prete"), `Commande #${o.number} prête`),
    refuse: async () => {
      const ok = await confirm({ title: `Refuser la commande #${o.number} ?`, text: "Le client verra que sa commande a été annulée. Cette action est définitive.", confirmLabel: "Refuser la commande" });
      if (ok) run(() => setOrderStatus(o.id, "annulee"), `Commande #${o.number} annulée`);
    },
    /** Gérant / manager : annuler une commande commencée, servie ou déjà payée (remboursement). */
    cancel: async () => {
      const ok = await confirm({
        title: o.paid ? `Annuler et rembourser la commande #${o.number} ?` : `Annuler la commande #${o.number} ?`,
        text: o.paid
          ? `Rendez ${fcfa(o.total)} au client. La vente sera retirée du chiffre d'affaires. Cette action est définitive.`
          : "La cuisine a déjà commencé : les ingrédients ne reviennent pas en stock. Cette action est définitive.",
        confirmLabel: o.paid ? "Annuler et rembourser" : "Annuler la commande",
      });
      if (ok) run(() => setOrderStatus(o.id, "annulee"), o.paid ? `Commande #${o.number} annulée et remboursée` : `Commande #${o.number} annulée`);
    },
    finish: () => (o.paid ? run(() => setOrderStatus(o.id, "terminee"), `Commande #${o.number} clôturée`) : setPayOpen(true)),
    pay: async (method: Parameters<typeof payOrder>[1], cash?: number) => {
      try {
        await payOrder(o.id, method, cash);
        if (o.status === "prete") await setOrderStatus(o.id, "terminee");
        setPayOpen(false);
        toast.success(`#${o.number} encaissée · ${paymentLabel[method]}`, { text: cash && cash > o.total ? `Monnaie rendue : ${fcfa(cash - o.total)}` : undefined });
      } catch (e) { toast.error("Paiement non enregistré", { text: errorMessage(e) }); }
    },
  };
}

export function OrderCard({ order: o, onOpen }: { order: Order; onOpen?: () => void }) {
  const lateAfter = useServio((s) => s.restaurant.lateAfterMinutes);
  const a = useOrderActions(o);
  const late = isLate(o, lateAfter);
  const mins = elapsedMinutes(o);

  return (
    <article className={cn(
      "rounded-2xl border bg-surface p-4 shadow-card transition animate-in",
      o.status === "nouvelle" ? "border-brand/40 ring-4 ring-brand/10" : "border-line/80",
      late && "border-bad/40 ring-4 ring-bad/10",
    )}>
      <button type="button" onClick={onOpen} className="flex w-full items-start gap-3 text-left" aria-label={`Détails de la commande ${o.number}`}>
        <ChannelIcon channel={o.channel} />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="font-display text-base font-extrabold tabular">#{o.number}</p>
            <span className="truncate text-sm font-semibold text-ink-2">{orderOrigin(o)}</span>
          </div>
          <p className={cn("mt-0.5 flex items-center gap-1 text-xs", late ? "font-semibold text-bad" : "text-muted")}>
            <Clock size={12} /> {clock(o.createdAt)} · {mins < 1 ? "à l'instant" : `${mins} min`}{late && " · en retard"}
          </p>
        </div>
        {o.paid ? <Badge tone="ok" size="sm">Payée</Badge> : <Badge size="sm">À payer</Badge>}
      </button>

      {(o.customerName || o.deliveryAddress) && (
        <div className="mt-3 space-y-1 rounded-xl bg-canvas px-3 py-2 text-[13px]">
          {o.customerName && (
            <p className="flex items-center gap-2"><Phone size={13} className="text-muted" /> {o.customerName}
              {o.customerPhone && <> · <a href={`tel:${o.customerPhone}`} className="font-semibold text-navy hover:underline">{o.customerPhone}</a></>}
            </p>
          )}
          {o.deliveryAddress && <p className="flex items-start gap-2"><MapPin size={13} className="mt-0.5 shrink-0 text-muted" /> {o.deliveryAddress}</p>}
        </div>
      )}

      <ul className="mt-3 space-y-1.5 text-sm">
        {o.items.map((i, idx) => (
          <li key={idx} className="flex gap-2">
            <span className="w-7 shrink-0 font-bold text-brand-700 tabular">{i.quantity}×</span>
            <span className="flex-1">{i.name}{i.note && <span className="block text-xs font-medium text-warn">↳ {i.note}</span>}</span>
          </li>
        ))}
      </ul>
      {o.note && <p className="mt-2.5 flex gap-2 rounded-lg bg-warn-50 px-2.5 py-1.5 text-[13px] font-medium text-warn"><StickyNote size={14} className="mt-0.5 shrink-0" /> {o.note}</p>}

      <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-line pt-3">
        <p className="font-display text-base font-extrabold tabular">{fcfa(o.total)}</p>
        <div className="flex gap-1.5">
          {o.status === "nouvelle" && (
            <>
              <Button size="sm" variant="ghost" onClick={a.refuse} aria-label="Refuser" className="text-bad hover:bg-bad-50 hover:text-bad"><X size={16} /></Button>
              <Button size="sm" onClick={a.accept}><ChefHat size={15} /> Accepter</Button>
            </>
          )}
          {o.status === "preparation" && <Button size="sm" variant="navy" onClick={a.ready}><Check size={15} /> Prête</Button>}
          {o.status === "prete" && <Button size="sm" variant="success" onClick={a.finish}><Check size={15} /> {finishLabel(o)}</Button>}
        </div>
      </div>

      <PaymentModal open={a.payOpen} onClose={() => a.setPayOpen(false)} total={o.total}
        title={`Encaisser #${o.number}`} description={`${orderOrigin(o)} · la commande sera clôturée.`} onPay={a.pay} />
    </article>
  );
}
