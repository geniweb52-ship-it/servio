"use client";

import { useEffect, useState } from "react";
import { Bike, Check, ChefHat, Clock, MapPin, Phone, ShoppingBag, StickyNote, UtensilsCrossed, X, Inbox } from "lucide-react";
import { Badge, Button, Card, EmptyState, Modal } from "@/components/ui";
import { PageHeader } from "@/components/page-header";
import { useServio } from "@/lib/store";
import type { Order, OrderChannel, OrderStatus, PaymentMethod } from "@/lib/types";
import { channelLabel, clock, cn, fcfa, paymentLabel, statusLabel, statusTone, timeAgo } from "@/lib/utils";

const columns: { status: OrderStatus; title: string; dot: string }[] = [
  { status: "nouvelle", title: "Nouvelles", dot: "bg-brand" },
  { status: "preparation", title: "En préparation", dot: "bg-info" },
  { status: "prete", title: "Prêtes", dot: "bg-ok" },
];

const channelIcon: Record<OrderChannel, typeof UtensilsCrossed> = { table: UtensilsCrossed, emporter: ShoppingBag, livraison: Bike };

export default function OrdersPage() {
  const orders = useServio((s) => s.orders);
  const [view, setView] = useState<"live" | "history">("live");
  const [channel, setChannel] = useState<OrderChannel | "all">("all");
  const [, tick] = useState(0);
  useEffect(() => { const i = setInterval(() => tick((n) => n + 1), 30_000); return () => clearInterval(i); }, []);

  const filtered = orders.filter((o) => channel === "all" || o.channel === channel);
  const history = filtered.filter((o) => o.status === "terminee" || o.status === "annulee");

  return (
    <div className="animate-in">
      <PageHeader
        title="Commandes"
        subtitle="Les commandes passées par QR code sur table et sur le mini-site arrivent ici en temps réel."
      />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-xl border border-line bg-surface p-1">
          {(["live", "history"] as const).map((v) => (
            <button key={v} onClick={() => setView(v)} className={cn("h-8 rounded-lg px-3.5 text-sm font-medium transition", view === v ? "bg-ink text-white" : "text-ink-2 hover:bg-line-2")}>
              {v === "live" ? "En cours" : "Historique"}
            </button>
          ))}
        </div>
        <div className="no-scrollbar flex gap-1.5 overflow-x-auto">
          {(["all", "table", "emporter", "livraison"] as const).map((c) => (
            <button key={c} onClick={() => setChannel(c)} className={cn("h-8 shrink-0 rounded-full border px-3.5 text-[13px] font-medium transition", channel === c ? "border-ink bg-ink text-white" : "border-line bg-surface text-ink-2 hover:border-ink/30")}>
              {c === "all" ? "Tous les canaux" : channelLabel[c]}
            </button>
          ))}
        </div>
      </div>

      {view === "live" ? (
        <div className="grid gap-4 lg:grid-cols-3">
          {columns.map((col) => {
            const list = filtered.filter((o) => o.status === col.status).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
            return (
              <section key={col.status} className="rounded-2xl bg-line-2/70 p-2.5">
                <header className="flex items-center gap-2 px-2 pb-2.5 pt-1">
                  <span className={cn("h-2 w-2 rounded-full", col.dot)} />
                  <h2 className="text-sm font-semibold">{col.title}</h2>
                  <span className="ml-auto rounded-full bg-surface px-2 text-xs font-semibold text-ink-2 tabular">{list.length}</span>
                </header>
                <div className="space-y-2.5">
                  {list.length === 0 && <p className="rounded-xl border border-dashed border-line px-4 py-8 text-center text-sm text-muted">Aucune commande</p>}
                  {list.map((o) => <OrderCard key={o.id} order={o} />)}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        <Card>
          {history.length === 0 ? (
            <EmptyState icon={<Inbox size={20} />} title="Pas encore d'historique" text="Les commandes terminées ou annulées apparaîtront ici." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-sm">
                <thead className="border-b border-line text-left text-xs text-muted">
                  <tr><th className="px-5 py-3 font-medium">N°</th><th className="py-3 font-medium">Canal</th><th className="py-3 font-medium">Client / table</th><th className="py-3 font-medium">Articles</th><th className="py-3 font-medium">Paiement</th><th className="py-3 font-medium">Statut</th><th className="px-5 py-3 text-right font-medium">Total</th></tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {history.map((o) => (
                    <tr key={o.id} className="hover:bg-canvas">
                      <td className="px-5 py-3"><p className="font-semibold tabular">#{o.number}</p><p className="text-xs text-muted">{clock(o.createdAt)}</p></td>
                      <td className="py-3">{channelLabel[o.channel]}</td>
                      <td className="py-3">{o.tableName ?? o.customerName ?? "—"}</td>
                      <td className="max-w-[240px] truncate py-3 text-muted">{o.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}</td>
                      <td className="py-3">{o.paid && o.paymentMethod ? paymentLabel[o.paymentMethod] : <span className="text-muted">—</span>}</td>
                      <td className="py-3"><Badge tone={statusTone[o.status]} dot>{statusLabel[o.status]}</Badge></td>
                      <td className="px-5 py-3 text-right font-semibold tabular">{fcfa(o.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

function OrderCard({ order: o }: { order: Order }) {
  const setStatus = useServio((s) => s.setOrderStatus);
  const markPaid = useServio((s) => s.markPaid);
  const [payOpen, setPayOpen] = useState(false);
  const Icon = channelIcon[o.channel];
  const minutes = Math.floor((Date.now() - new Date(o.createdAt).getTime()) / 60000);
  const late = o.status !== "prete" && minutes >= 20;

  const finish = () => (o.paid ? setStatus(o.id, "terminee") : setPayOpen(true));

  return (
    <Card className={cn("p-4 animate-in", o.status === "nouvelle" && "ring-2 ring-brand/25")}>
      <div className="flex items-start gap-3">
        <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-xl", o.channel === "table" ? "bg-brand-50 text-brand" : o.channel === "livraison" ? "bg-info-50 text-info" : "bg-line-2 text-ink")}>
          <Icon size={18} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="font-semibold tabular">#{o.number}</p>
            <span className="truncate text-sm font-medium text-ink-2">{o.tableName ?? channelLabel[o.channel]}</span>
          </div>
          <p className={cn("mt-0.5 flex items-center gap-1 text-xs", late ? "font-medium text-bad" : "text-muted")}>
            <Clock size={12} /> {timeAgo(o.createdAt)} · {clock(o.createdAt)}
          </p>
        </div>
        {o.paid ? <Badge tone="ok">Payée</Badge> : <Badge>Non payée</Badge>}
      </div>

      {(o.customerName || o.deliveryAddress) && (
        <div className="mt-3 space-y-1 rounded-xl bg-canvas px-3 py-2 text-[13px]">
          {o.customerName && <p className="flex items-center gap-2"><Phone size={13} className="text-muted" /> {o.customerName} · <a href={`tel:${o.customerPhone}`} className="font-medium hover:underline">{o.customerPhone}</a></p>}
          {o.deliveryAddress && <p className="flex items-center gap-2"><MapPin size={13} className="text-muted" /> {o.deliveryAddress}</p>}
        </div>
      )}

      <ul className="mt-3 space-y-1.5 text-sm">
        {o.items.map((i, idx) => (
          <li key={idx} className="flex gap-2">
            <span className="w-6 shrink-0 font-semibold tabular">{i.quantity}×</span>
            <span className="flex-1">{i.name}{i.note && <span className="block text-xs text-muted">↳ {i.note}</span>}</span>
          </li>
        ))}
      </ul>
      {o.note && <p className="mt-2.5 flex gap-2 rounded-lg bg-warn-50 px-2.5 py-1.5 text-[13px] text-warn"><StickyNote size={14} className="mt-0.5 shrink-0" /> {o.note}</p>}

      <div className="mt-3.5 flex items-center justify-between border-t border-line pt-3">
        <p className="text-[15px] font-semibold tabular">{fcfa(o.total)}</p>
        <div className="flex gap-1.5">
          {o.status === "nouvelle" && (
            <>
              <Button size="sm" variant="ghost" onClick={() => setStatus(o.id, "annulee")} aria-label="Refuser"><X size={15} /></Button>
              <Button size="sm" onClick={() => setStatus(o.id, "preparation")}><ChefHat size={15} /> Accepter</Button>
            </>
          )}
          {o.status === "preparation" && <Button size="sm" variant="dark" onClick={() => setStatus(o.id, "prete")}><Check size={15} /> Prête</Button>}
          {o.status === "prete" && (
            <Button size="sm" variant="dark" onClick={finish}>
              <Check size={15} /> {o.channel === "livraison" ? "Livrée" : o.channel === "emporter" ? "Récupérée" : "Servie"}
            </Button>
          )}
        </div>
      </div>

      <PayModal open={payOpen} onClose={() => setPayOpen(false)} order={o} onPay={(m) => { markPaid(o.id, m); setStatus(o.id, "terminee"); setPayOpen(false); }} />
    </Card>
  );
}

function PayModal({ open, onClose, order, onPay }: { open: boolean; onClose: () => void; order: Order; onPay: (m: PaymentMethod) => void }) {
  const methods: PaymentMethod[] = ["especes", "wave", "orange_money", "carte"];
  return (
    <Modal open={open} onClose={onClose} size="sm" title={`Encaisser #${order.number}`} description="Choisissez le moyen de paiement pour clôturer la commande.">
      <p className="mb-4 rounded-2xl bg-canvas py-5 text-center text-3xl font-semibold tracking-tight tabular">{fcfa(order.total)}</p>
      <div className="grid grid-cols-2 gap-2">
        {methods.map((m) => (
          <button key={m} onClick={() => onPay(m)} className="h-14 rounded-xl border border-line bg-surface text-sm font-medium transition hover:border-ink hover:bg-canvas active:scale-[0.98]">
            {paymentLabel[m]}
          </button>
        ))}
      </div>
    </Modal>
  );
}
