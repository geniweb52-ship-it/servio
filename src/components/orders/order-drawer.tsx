"use client";

import { Check, ChefHat, Clock, CreditCard, MapPin, Phone, StickyNote, X } from "lucide-react";
import { Badge, Button, Drawer } from "@/components/ui";
import { useSession } from "@/lib/auth/session";
import { finishLabel } from "@/lib/domain/orders";
import type { Order } from "@/lib/types";
import { channelLabel, clock, cn, fcfa, longDate, orderOrigin, paymentLabel, statusLabel, statusTone } from "@/lib/utils";
import { ChannelIcon, PaymentGlyph } from "./meta";
import { useOrderActions } from "./order-card";
import { PaymentModal } from "./payment-modal";

/** Détail complet d'une commande, avec chronologie et actions. */
export function OrderDrawer({ order: o, onClose, canManage = true }: { order: Order | null; onClose: () => void; canManage?: boolean }) {
  if (!o) return null;
  return <Inner o={o} onClose={onClose} canManage={canManage} />;
}

function Inner({ o, onClose, canManage }: { o: Order; onClose: () => void; canManage: boolean }) {
  const a = useOrderActions(o);
  const role = useSession((s) => s.user?.role);
  // « Nouvelle » non payée : le bouton Refuser suffit. Sinon, annulation réservée au gérant / manager (règle de l'API).
  const canCancel = canManage && (role === "gerant" || role === "manager") && o.status !== "annulee" && (o.status !== "nouvelle" || o.paid);
  const steps = [
    { label: "Reçue", at: o.createdAt, done: true },
    { label: "Acceptée · en préparation", at: o.acceptedAt, done: ["preparation", "prete", "terminee"].includes(o.status) },
    { label: "Prête", at: o.readyAt, done: ["prete", "terminee"].includes(o.status) },
    { label: finishLabel(o), at: o.status === "terminee" ? o.updatedAt : undefined, done: o.status === "terminee" },
  ];
  return (
    <Drawer
      open onClose={onClose}
      title={<span className="flex items-center gap-2">Commande #{o.number} <Badge tone={statusTone[o.status]} dot>{statusLabel[o.status]}</Badge></span>}
      description={`${longDate(o.createdAt)} à ${clock(o.createdAt)}`}
      footer={canManage && o.status !== "terminee" && o.status !== "annulee" ? (
        <div className="flex w-full gap-2">
          {o.status === "nouvelle" && <Button variant="secondary" onClick={a.refuse} className="text-bad"><X size={16} /> Refuser</Button>}
          {!o.paid && o.status !== "prete" && <Button variant="secondary" onClick={() => a.setPayOpen(true)}><CreditCard size={16} /> Encaisser</Button>}
          <div className="flex-1" />
          {o.status === "nouvelle" && <Button onClick={a.accept}><ChefHat size={16} /> Accepter</Button>}
          {o.status === "preparation" && <Button variant="navy" onClick={a.ready}><Check size={16} /> Marquer prête</Button>}
          {o.status === "prete" && <Button variant="success" onClick={a.finish}><Check size={16} /> {finishLabel(o)}</Button>}
        </div>
      ) : undefined}
    >
      <div className="flex items-center gap-3 rounded-2xl border border-line p-4">
        <ChannelIcon channel={o.channel} size="lg" />
        <div>
          <p className="font-display text-base font-bold">{orderOrigin(o)}</p>
          <p className="text-sm text-muted">{channelLabel[o.channel]}{o.cashierName ? ` · saisie par ${o.cashierName}` : ""}</p>
        </div>
      </div>

      {(o.customerName || o.deliveryAddress) && (
        <div className="mt-3 space-y-2 rounded-2xl bg-canvas p-4 text-sm">
          {o.customerName && <p className="flex items-center gap-2"><Phone size={15} className="text-muted" /> <b>{o.customerName}</b>{o.customerPhone && <a href={`tel:${o.customerPhone}`} className="ml-auto font-semibold text-navy">{o.customerPhone}</a>}</p>}
          {o.deliveryAddress && <p className="flex items-start gap-2"><MapPin size={15} className="mt-0.5 text-muted" /> {o.deliveryAddress}</p>}
        </div>
      )}

      <h3 className="mb-2 mt-6 text-xs font-semibold uppercase tracking-wide text-muted">Articles</h3>
      <ul className="divide-y divide-line rounded-2xl border border-line">
        {o.items.map((i, k) => (
          <li key={k} className="flex gap-3 px-4 py-3 text-sm">
            <span className="font-bold text-brand-700 tabular">{i.quantity}×</span>
            <span className="flex-1">{i.name}{i.note && <span className="block text-xs text-warn">↳ {i.note}</span>}</span>
            <span className="font-semibold tabular">{fcfa(i.unitPrice * i.quantity)}</span>
          </li>
        ))}
      </ul>
      {o.note && <p className="mt-3 flex gap-2 rounded-xl bg-warn-50 px-3 py-2 text-sm text-warn"><StickyNote size={15} className="mt-0.5 shrink-0" /> {o.note}</p>}

      <div className="mt-4 space-y-1.5 rounded-2xl bg-canvas p-4 text-sm">
        <div className="flex justify-between text-muted"><span>Sous-total</span><span className="tabular">{fcfa(o.subtotal)}</span></div>
        {o.deliveryFee > 0 && <div className="flex justify-between text-muted"><span>Livraison</span><span className="tabular">{fcfa(o.deliveryFee)}</span></div>}
        <div className="flex justify-between pt-1 font-display text-lg font-extrabold"><span>Total</span><span className="tabular">{fcfa(o.total)}</span></div>
        <div className="flex items-center gap-2 border-t border-line pt-3">
          {o.refundedAt && o.paymentMethod ? (
            <><PaymentGlyph method={o.paymentMethod} size={28} /><span className="font-medium text-bad">Remboursée · {paymentLabel[o.paymentMethod]}</span>
              <span className="ml-auto text-xs text-muted">{fcfa(o.total)} rendus au client</span></>
          ) : o.paid && o.paymentMethod ? (
            <><PaymentGlyph method={o.paymentMethod} size={28} /><span className="font-medium">Payée · {paymentLabel[o.paymentMethod]}</span>
              {o.cashReceived && o.cashReceived > o.total && <span className="ml-auto text-xs text-muted">rendu {fcfa(o.cashReceived - o.total)}</span>}</>
          ) : (
            <span className="text-muted">Non payée{o.paymentMethod ? ` · prévu : ${paymentLabel[o.paymentMethod]}` : ""}</span>
          )}
        </div>
      </div>

      {canCancel && (
        <button type="button" onClick={a.cancel} className="mt-4 flex items-center gap-1.5 text-sm font-semibold text-bad hover:underline">
          <X size={15} /> {o.paid ? "Annuler et rembourser" : "Annuler la commande"}
        </button>
      )}

      {o.status !== "annulee" && (
        <>
          <h3 className="mb-3 mt-6 text-xs font-semibold uppercase tracking-wide text-muted">Suivi</h3>
          <ol className="relative ml-2 space-y-4 border-l-2 border-line pl-5">
            {steps.map((s) => (
              <li key={s.label} className="relative">
                <span className={cn("absolute -left-[27px] top-0.5 grid h-4 w-4 place-items-center rounded-full ring-4 ring-surface", s.done ? "bg-ok" : "bg-line")}>
                  {s.done && <Check size={10} className="text-white" strokeWidth={3} />}
                </span>
                <p className={cn("text-sm font-semibold", !s.done && "text-muted")}>{s.label}</p>
                {s.at && s.done && <p className="flex items-center gap-1 text-xs text-muted"><Clock size={11} /> {clock(s.at)}</p>}
              </li>
            ))}
          </ol>
        </>
      )}

      <PaymentModal open={a.payOpen} onClose={() => a.setPayOpen(false)} total={o.total} title={`Encaisser #${o.number}`} onPay={a.pay} />
    </Drawer>
  );
}
