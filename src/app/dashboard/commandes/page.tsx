"use client";

import { useMemo, useState } from "react";
import { Inbox, Monitor } from "lucide-react";
import { Require } from "@/components/layout/require";
import { ChannelIcon, PaymentGlyph } from "@/components/orders/meta";
import { OrderCard } from "@/components/orders/order-card";
import { OrderDrawer } from "@/components/orders/order-drawer";
import { Badge, Card, ChipGroup, DataTable, EmptyState, LinkButton, PageHeader, SearchInput, Segmented } from "@/components/ui";
import { summary } from "@/lib/domain/orders";
import { useNow } from "@/lib/hooks";
import { useServio } from "@/lib/store/restaurant";
import type { OrderChannel, OrderStatus } from "@/lib/types";
import { channelLabel, clock, cn, fcfa, orderOrigin, paymentLabel, shortDate, statusLabel, statusTone } from "@/lib/utils";

const COLUMNS: { status: OrderStatus; title: string; dot: string; empty: string }[] = [
  { status: "nouvelle", title: "Nouvelles", dot: "bg-brand", empty: "Les nouvelles commandes arrivent ici." },
  { status: "preparation", title: "En préparation", dot: "bg-navy-600", empty: "Aucune commande en cuisine." },
  { status: "prete", title: "Prêtes", dot: "bg-ok", empty: "Rien à servir pour le moment." },
];

export default function OrdersPage() {
  return <Require perm="orders.manage"><Orders /></Require>;
}

function Orders() {
  useNow(30_000);
  const orders = useServio((s) => s.orders);
  const [view, setView] = useState<"live" | "history">("live");
  const [channel, setChannel] = useState<OrderChannel | "all">("all");
  const [q, setQ] = useState("");
  const [mobileCol, setMobileCol] = useState<OrderStatus>("nouvelle");
  const [selected, setSelected] = useState<string | null>(null);

  const filtered = useMemo(() => orders.filter((o) =>
    (channel === "all" || o.channel === channel) &&
    (!q || `${o.number} ${o.customerName ?? ""} ${o.tableName ?? ""} ${o.customerPhone ?? ""}`.toLowerCase().includes(q.toLowerCase())),
  ), [orders, channel, q]);
  const history = filtered.filter((o) => o.status === "terminee" || o.status === "annulee");
  const count = (s: OrderStatus) => filtered.filter((o) => o.status === s).length;
  const selectedOrder = orders.find((o) => o.id === selected) ?? null;

  return (
    <div>
      <PageHeader
        title="Commandes"
        subtitle="QR code sur table, mini-site et caisse : toutes les commandes arrivent ici en temps réel."
        actions={<LinkButton href="/caisse" variant="secondary"><Monitor size={16} /> Nouvelle commande en caisse</LinkButton>}
      />

      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center">
        <Segmented value={view} onChange={setView} options={[
          { value: "live", label: "En cours", count: filtered.filter((o) => ["nouvelle", "preparation", "prete"].includes(o.status)).length },
          { value: "history", label: "Historique" },
        ]} />
        <ChipGroup
          className="lg:ml-2"
          value={channel}
          onChange={setChannel}
          options={[{ value: "all", label: "Tous les canaux" }, ...(["table", "comptoir", "emporter", "livraison"] as const).map((c) => ({ value: c, label: channelLabel[c] }))]}
        />
        <SearchInput value={q} onChange={setQ} placeholder="N°, client, table…" className="lg:ml-auto lg:w-64" />
      </div>

      {view === "live" ? (
        <>
          {/* Mobile : une colonne à la fois */}
          <div className="mb-3 lg:hidden">
            <Segmented full value={mobileCol} onChange={setMobileCol} options={COLUMNS.map((c) => ({ value: c.status, label: c.title, count: count(c.status) }))} />
          </div>
          <div className="grid gap-4 lg:grid-cols-3">
            {COLUMNS.map((col) => {
              const list = filtered.filter((o) => o.status === col.status).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
              return (
                <section key={col.status} className={cn("rounded-3xl bg-line-2/60 p-2.5 lg:block", mobileCol === col.status ? "block" : "hidden")}>
                  <header className="flex items-center gap-2 px-2 pb-3 pt-1.5">
                    <span className={cn("h-2.5 w-2.5 rounded-full", col.dot)} />
                    <h2 className="font-display text-sm font-bold">{col.title}</h2>
                    <span className="ml-auto rounded-full bg-surface px-2.5 text-xs font-bold text-ink-2 shadow-soft tabular">{list.length}</span>
                  </header>
                  <div className="space-y-2.5">
                    {list.length === 0 && <p className="rounded-2xl border border-dashed border-line bg-surface/50 px-4 py-10 text-center text-sm text-muted">{col.empty}</p>}
                    {list.map((o) => <OrderCard key={o.id} order={o} onOpen={() => setSelected(o.id)} />)}
                  </div>
                </section>
              );
            })}
          </div>
        </>
      ) : (
        <Card className="overflow-hidden">
          <DataTable
            rows={history}
            rowKey={(o) => o.id}
            onRowClick={(o) => setSelected(o.id)}
            empty={<EmptyState icon={<Inbox size={22} />} title="Pas encore d'historique" text="Les commandes terminées ou annulées apparaîtront ici." />}
            columns={[
              { key: "n", header: "Commande", cell: (o) => <div><p className="font-semibold tabular">#{o.number}</p><p className="text-xs text-muted">{shortDate(o.createdAt)} · {clock(o.createdAt)}</p></div> },
              { key: "c", header: "Origine", cell: (o) => <div className="flex items-center gap-2.5"><ChannelIcon channel={o.channel} size="sm" /><div><p className="font-medium">{orderOrigin(o)}</p>{o.customerName && <p className="text-xs text-muted">{o.customerName}</p>}</div></div> },
              { key: "i", header: "Articles", cell: (o) => <span className="block max-w-[260px] truncate text-muted">{summary(o)}</span> },
              { key: "p", header: "Paiement", cell: (o) => o.refundedAt ? <span className="font-medium text-bad">Remboursée</span> : o.paid && o.paymentMethod ? <span className="flex items-center gap-2"><PaymentGlyph method={o.paymentMethod} size={24} />{paymentLabel[o.paymentMethod]}</span> : <span className="text-muted">—</span> },
              { key: "s", header: "Statut", cell: (o) => <Badge tone={statusTone[o.status]} dot>{statusLabel[o.status]}</Badge> },
              { key: "t", header: "Total", align: "right", cell: (o) => <span className="font-semibold tabular">{fcfa(o.total)}</span> },
            ]}
            mobile={(o) => (
              <div className="flex items-center gap-3">
                <ChannelIcon channel={o.channel} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">#{o.number} · {orderOrigin(o)}</p>
                  <p className="truncate text-xs text-muted">{clock(o.createdAt)} · {o.refundedAt ? "remboursée" : o.paid && o.paymentMethod ? paymentLabel[o.paymentMethod] : "non payée"}</p>
                </div>
                <div className="text-right"><p className="text-sm font-semibold tabular">{fcfa(o.total)}</p><Badge size="sm" tone={statusTone[o.status]}>{statusLabel[o.status]}</Badge></div>
              </div>
            )}
          />
        </Card>
      )}

      <OrderDrawer order={selectedOrder} onClose={() => setSelected(null)} />
    </div>
  );
}
