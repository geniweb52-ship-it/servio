"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Banknote, ChevronRight, Clock, History, Monitor, Receipt, ShoppingBag, Wallet } from "lucide-react";
import { FocusShell } from "@/components/layout/focus-shell";
import { ChannelIcon, PaymentGlyph } from "@/components/orders/meta";
import { useOrderActions } from "@/components/orders/order-card";
import { OrderDrawer } from "@/components/orders/order-drawer";
import { PaymentModal } from "@/components/orders/payment-modal";
import { Ticket, type PosChannel, type TicketLine } from "@/components/pos/ticket";
import { Badge, Button, Card, ChipGroup, DishImage, EmptyState, SearchInput, Segmented, toast } from "@/components/ui";
import { errorMessage } from "@/lib/api/client";
import { itemsCount, summary } from "@/lib/domain/orders";
import { byPayment, todayStats } from "@/lib/domain/stats";
import { dishCapacity } from "@/lib/domain/stock";
import { useNewOrders, useNow } from "@/lib/hooks";
import { useRealtime } from "@/lib/realtime";
import { placeStaffOrder, type PlaceOrderInput } from "@/lib/services/orders";
import { useServio } from "@/lib/store/restaurant";
import type { Order, PaymentMethod } from "@/lib/types";
import { clock, cn, fcfa, minutesSince, num, orderOrigin, paymentLabel, statusLabel, statusTone } from "@/lib/utils";

type View = "vente" | "encaisser" | "historique";

export default function CashierPage() {
  useRealtime();
  useNow(30_000);
  const router = useRouter();
  const orders = useServio((s) => s.orders);
  const [view, setView] = useState<View>("vente");
  const toCollect = orders.filter((o) => !o.paid && o.status !== "annulee");

  useNewOrders((o) => toast.order(`Nouvelle commande #${o.number}`, {
    text: `${orderOrigin(o)} · ${fcfa(o.total)}`, action: { label: "Voir", onClick: () => router.push("/dashboard/commandes") },
  }), { ignoreStaffOrders: true });

  return (
    <FocusShell
      title="Caisse"
      icon={<Monitor size={17} />}
      center={
        <Segmented full value={view} onChange={setView} options={[
          { value: "vente", label: "Nouvelle vente" },
          { value: "encaisser", label: "À encaisser", count: toCollect.length },
          { value: "historique", label: "Ventes du jour" },
        ]} />
      }
    >
      {view === "vente" && <SaleView />}
      {view === "encaisser" && <CollectView orders={toCollect} />}
      {view === "historique" && <HistoryView orders={orders} />}
    </FocusShell>
  );
}

/* ------------------------------------------------------------------ */
/* Nouvelle vente                                                     */
/* ------------------------------------------------------------------ */

function SaleView() {
  const dishes = useServio((s) => s.dishes);
  const categories = useServio((s) => s.categories);
  const stock = useServio((s) => s.stock);
  const tables = useServio((s) => s.tables);
  const [cat, setCat] = useState("all");
  const [q, setQ] = useState("");
  const [lines, setLines] = useState<TicketLine[]>([]);
  const [channel, setChannel] = useState<PosChannel>("comptoir");
  const [tableId, setTableId] = useState("");
  const [customer, setCustomer] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [bump, setBump] = useState(0);

  const sortedCats = [...categories].sort((a, b) => a.position - b.position);
  const visible = dishes.filter((d) => d.active && (cat === "all" || d.categoryId === cat) && d.name.toLowerCase().includes(q.toLowerCase()));
  const qtyOf = (id: string) => lines.find((l) => l.dishId === id)?.quantity ?? 0;
  const capacityLeft = (d: (typeof dishes)[number]) => dishCapacity(d, stock) - qtyOf(d.id);
  const total = lines.reduce((s, l) => s + (dishes.find((d) => d.id === l.dishId)?.price ?? 0) * l.quantity, 0);
  const count = lines.reduce((s, l) => s + l.quantity, 0);

  const add = (dishId: string, delta: number) => {
    setLines((ls) => {
      const cur = ls.find((l) => l.dishId === dishId);
      if (!cur) return delta > 0 ? [...ls, { dishId, quantity: delta }] : ls;
      const qn = cur.quantity + delta;
      return qn <= 0 ? ls.filter((l) => l.dishId !== dishId) : ls.map((l) => (l.dishId === dishId ? { ...l, quantity: qn } : l));
    });
    if (delta > 0) setBump((b) => b + 1);
  };

  const reset = () => { setLines([]); setCustomer(""); setNote(""); setTableId(""); setSheet(false); };

  const input = (): PlaceOrderInput => ({
    channel, tableId: channel === "table" ? tableId : undefined, customerName: customer.trim() || undefined, note: note.trim() || undefined,
    items: lines.map((l) => { const d = dishes.find((x) => x.id === l.dishId)!; return { dishId: d.id, name: d.name, unitPrice: d.price, quantity: l.quantity, note: l.note }; }),
  });

  const send = async (payment?: { method: PaymentMethod; cashReceived?: number }) => {
    setBusy(true);
    try {
      const o = await placeStaffOrder(input(), payment);
      toast.success(payment ? `Vente #${o.number} encaissée` : `Commande #${o.number} envoyée en cuisine`, {
        text: payment?.cashReceived && payment.cashReceived > o.total ? `Monnaie à rendre : ${fcfa(payment.cashReceived - o.total)}` : `${orderOrigin(o)} · ${fcfa(o.total)}`,
      });
      setPayOpen(false);
      reset();
    } catch (e) {
      toast.error("Commande non enregistrée", { text: errorMessage(e) });
    } finally { setBusy(false); }
  };

  const ticket = (onClose?: () => void) => (
    <Ticket
      lines={lines} dishes={dishes} tables={tables} channel={channel} setChannel={setChannel} tableId={tableId} setTableId={setTableId}
      customer={customer} setCustomer={setCustomer} note={note} setNote={setNote} onQty={add} onClear={() => setLines([])}
      onSend={() => send()} onPay={() => setPayOpen(true)} busy={busy} onClose={onClose} capacityLeft={capacityLeft}
    />
  );

  return (
    <div className="flex min-h-0 flex-1">
      <div className="min-w-0 flex-1 p-3 pb-28 sm:p-5 lg:pb-5">
        <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center">
          <ChipGroup value={cat} onChange={setCat} options={[{ value: "all", label: "Tout" }, ...sortedCats.map((c) => ({ value: c.id, label: c.name }))]} />
          <SearchInput value={q} onChange={setQ} placeholder="Rechercher un plat…" className="xl:ml-auto xl:w-64" />
        </div>
        {visible.length === 0 ? (
          <Card><EmptyState icon={<ShoppingBag size={22} />} title="Aucun plat" text="Aucun plat actif ne correspond à cette recherche." /></Card>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
            {visible.map((d) => {
              const left = capacityLeft(d);
              const out = dishCapacity(d, stock) <= 0;
              const q2 = qtyOf(d.id);
              return (
                <button key={d.id} onClick={() => add(d.id, 1)} disabled={left <= 0}
                  className={cn("group relative overflow-hidden rounded-2xl border bg-surface text-left shadow-card transition active:scale-[0.97] disabled:opacity-50",
                    q2 > 0 ? "border-brand ring-2 ring-brand/25" : "border-line/80 hover:border-navy/20")}>
                  <DishImage name={d.name} image={d.image} className="h-24 w-full sm:h-28" rounded="rounded-none" />
                  <div className="p-3">
                    <p className="line-clamp-1 text-sm font-semibold">{d.name}</p>
                    <p className="mt-0.5 font-display text-[15px] font-extrabold tabular">{out ? <span className="text-sm font-semibold text-bad">Épuisé</span> : fcfa(d.price)}</p>
                  </div>
                  {q2 > 0 && <span key={q2} className="absolute right-2 top-2 grid h-8 min-w-8 place-items-center rounded-full bg-brand px-2 text-sm font-bold text-white shadow-brand animate-bump">{q2}</span>}
                  {!out && left > 0 && left <= 5 && <span className="absolute left-2 top-2 rounded-full bg-white/95 px-2 py-0.5 text-[11px] font-semibold text-warn shadow-soft">Reste {left}</span>}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Ticket — tablette / ordinateur */}
      <aside className="sticky top-16 hidden h-[calc(100dvh-4rem)] w-[380px] shrink-0 border-l border-line bg-surface lg:block xl:w-[420px]">
        {ticket()}
      </aside>

      {/* Ticket — mobile */}
      {count > 0 && !sheet && (
        <div className="fixed inset-x-0 bottom-0 z-30 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
          <button onClick={() => setSheet(true)} className="flex h-16 w-full items-center gap-3 rounded-2xl bg-navy px-4 text-white shadow-pop active:scale-[0.99] animate-in">
            <span key={bump} className="grid h-9 min-w-9 place-items-center rounded-xl bg-brand px-2 font-bold tabular animate-bump">{count}</span>
            <span className="flex-1 text-left font-semibold">Voir le ticket</span>
            <span className="font-display text-lg font-extrabold tabular">{fcfa(total)}</span>
            <ChevronRight size={18} className="text-white/60" />
          </button>
        </div>
      )}
      {sheet && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-navy-950/45 animate-fade" onClick={() => setSheet(false)} />
          <div className="absolute inset-x-0 bottom-0 h-[88dvh] rounded-t-[28px] bg-surface shadow-pop animate-sheet">{ticket(() => setSheet(false))}</div>
        </div>
      )}

      <PaymentModal open={payOpen} onClose={() => setPayOpen(false)} total={total} title="Encaisser la vente"
        description={`${count} article(s) · la commande part en cuisine après paiement.`} onPay={(m, cash) => send({ method: m, cashReceived: cash })} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* À encaisser                                                        */
/* ------------------------------------------------------------------ */

function CollectView({ orders }: { orders: Order[] }) {
  const [selected, setSelected] = useState<string | null>(null);
  const all = useServio((s) => s.orders);
  const sorted = [...orders].sort((a, b) => (a.status === "prete" ? -1 : 0) - (b.status === "prete" ? -1 : 0) || a.createdAt.localeCompare(b.createdAt));
  return (
    <div className="mx-auto w-full max-w-5xl p-3 sm:p-5">
      <div className="mb-4">
        <h1 className="font-display text-2xl font-extrabold">À encaisser</h1>
        <p className="text-sm text-muted">Commandes non payées, les plus urgentes (prêtes) en premier.</p>
      </div>
      {sorted.length === 0 ? (
        <Card><EmptyState icon={<Wallet size={22} />} title="Tout est encaissé" text="Aucune commande en attente de paiement." /></Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {sorted.map((o) => <CollectCard key={o.id} order={o} onOpen={() => setSelected(o.id)} />)}
        </div>
      )}
      <OrderDrawer order={all.find((o) => o.id === selected) ?? null} onClose={() => setSelected(null)} canManage />
    </div>
  );
}

function CollectCard({ order: o, onOpen }: { order: Order; onOpen: () => void }) {
  const a = useOrderActions(o);
  return (
    <Card className={cn("flex items-center gap-3 p-4", o.status === "prete" && "border-ok/40 ring-4 ring-ok/10")}>
      <button onClick={onOpen} className="flex min-w-0 flex-1 items-center gap-3 text-left">
        <ChannelIcon channel={o.channel} size="lg" />
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-display font-extrabold">#{o.number} <span className="truncate font-sans text-sm font-semibold text-ink-2">{orderOrigin(o)}</span></p>
          <p className="truncate text-xs text-muted">{summary(o)}</p>
          <div className="mt-1 flex items-center gap-2"><Badge size="sm" tone={statusTone[o.status]} dot>{statusLabel[o.status]}</Badge><span className="flex items-center gap-1 text-xs text-muted"><Clock size={11} />{minutesSince(o.createdAt)} min</span></div>
        </div>
      </button>
      <div className="shrink-0 text-right">
        <p className="font-display text-lg font-extrabold tabular">{fcfa(o.total)}</p>
        <Button size="sm" variant="success" className="mt-1" onClick={() => a.setPayOpen(true)}><Banknote size={15} /> Encaisser</Button>
      </div>
      <PaymentModal open={a.payOpen} onClose={() => a.setPayOpen(false)} total={o.total} title={`Encaisser #${o.number}`} description={orderOrigin(o)} onPay={a.pay} />
    </Card>
  );
}

/* ------------------------------------------------------------------ */
/* Historique des ventes                                              */
/* ------------------------------------------------------------------ */

function HistoryView({ orders }: { orders: Order[] }) {
  const [selected, setSelected] = useState<string | null>(null);
  const today = todayStats(orders);
  const paid = today.orders.filter((o) => o.paid);
  const pay = byPayment(paid);
  const encaisse = paid.reduce((s, o) => s + o.total, 0);
  const list = useMemo(() => [...paid].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)), [paid]);

  return (
    <div className="mx-auto w-full max-w-5xl p-3 sm:p-5">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold">Ventes du jour</h1>
          <p className="text-sm text-muted">{num(paid.length)} ventes encaissées · {num(today.count - paid.length)} non payées</p>
        </div>
        <Button variant="secondary" onClick={() => window.print()}><Receipt size={16} /> Imprimer le point de caisse</Button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-2xl bg-navy p-4 text-white sm:col-span-2 lg:col-span-1">
          <p className="text-xs text-white/60">Total encaissé</p>
          <p className="mt-1 font-display text-2xl font-extrabold tabular">{fcfa(encaisse)}</p>
        </div>
        {(Object.keys(pay) as PaymentMethod[]).map((m) => (
          <div key={m} className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-4 shadow-card">
            <PaymentGlyph method={m} size={34} />
            <div className="min-w-0"><p className="text-xs text-muted">{paymentLabel[m]}</p><p className="font-display font-extrabold tabular">{fcfa(pay[m])}</p></div>
          </div>
        ))}
      </div>

      <Card className="mt-4 overflow-hidden">
        {list.length === 0 ? (
          <EmptyState icon={<History size={22} />} title="Aucune vente encaissée" text="Les ventes payées aujourd'hui s'afficheront ici." />
        ) : (
          <ul className="divide-y divide-line">
            {list.map((o) => (
              <li key={o.id}>
                <button onClick={() => setSelected(o.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-canvas sm:px-5">
                  <PaymentGlyph method={o.paymentMethod!} size={36} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">#{o.number} · {orderOrigin(o)}</p>
                    <p className="truncate text-xs text-muted">{clock(o.updatedAt)} · {itemsCount(o)} article(s) · {paymentLabel[o.paymentMethod!]}{o.cashierName ? ` · ${o.cashierName}` : ""}</p>
                  </div>
                  <p className="font-display font-extrabold tabular">{fcfa(o.total)}</p>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <OrderDrawer order={orders.find((o) => o.id === selected) ?? null} onClose={() => setSelected(null)} canManage={false} />
    </div>
  );
}
