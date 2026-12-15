"use client";

import Link from "next/link";
import { ArrowRight, ArrowUpRight, Boxes, ReceiptText, TrendingUp, Wallet, AlertTriangle } from "lucide-react";
import { Badge, Card } from "@/components/ui";
import { PageHeader } from "@/components/page-header";
import { stockLevel, useServio } from "@/lib/store";
import { channelLabel, clock, cn, fcfa, isToday, num, statusLabel, statusTone } from "@/lib/utils";
import type { OrderChannel } from "@/lib/types";

export default function Overview() {
  const { orders, stock, restaurant } = useServio();
  const today = orders.filter((o) => isToday(o.createdAt) && o.status !== "annulee");
  const revenue = today.reduce((s, o) => s + o.total, 0);
  const avg = today.length ? revenue / today.length : 0;
  const alerts = stock.filter((s) => stockLevel(s) !== "ok").sort((a, b) => a.quantity - b.quantity);
  const stockValue = stock.reduce((s, i) => s + i.quantity * i.unitCost, 0);
  const active = orders.filter((o) => ["nouvelle", "preparation", "prete"].includes(o.status));

  // Ventes par heure (11h → 23h)
  const hours = Array.from({ length: 13 }, (_, i) => i + 11);
  const byHour = hours.map((h) => today.filter((o) => new Date(o.createdAt).getHours() === h).reduce((s, o) => s + o.total, 0));
  const maxHour = Math.max(...byHour, 1);
  const nowH = new Date().getHours();

  // Canaux
  const channels: OrderChannel[] = ["table", "emporter", "livraison"];
  const byChannel = channels.map((c) => ({ c, n: today.filter((o) => o.channel === c).length }));

  // Top plats
  const counts = new Map<string, { name: string; qty: number; total: number }>();
  today.forEach((o) => o.items.forEach((i) => {
    const cur = counts.get(i.dishId) ?? { name: i.name, qty: 0, total: 0 };
    cur.qty += i.quantity; cur.total += i.quantity * i.unitPrice;
    counts.set(i.dishId, cur);
  }));
  const top = [...counts.values()].sort((a, b) => b.qty - a.qty).slice(0, 5);
  const topMax = top[0]?.qty ?? 1;

  const greeting = nowH < 12 ? "Bonjour" : nowH < 18 ? "Bon après-midi" : "Bonsoir";

  return (
    <div className="animate-in">
      <PageHeader
        title={`${greeting} 👋`}
        subtitle={`Voici l'activité de ${restaurant.name} aujourd'hui, ${new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}.`}
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi icon={Wallet} label="Ventes du jour" value={fcfa(revenue)} hint={`${today.length} commandes`} accent />
        <Kpi icon={ReceiptText} label="En cours" value={num(active.length)} hint={`${active.filter((o) => o.status === "nouvelle").length} nouvelle(s) à traiter`} href="/dashboard/commandes" />
        <Kpi icon={TrendingUp} label="Panier moyen" value={fcfa(avg)} hint="par commande" />
        <Kpi icon={Boxes} label="Valeur du stock" value={fcfa(stockValue)} hint={`${alerts.length} portion(s) en alerte`} href="/dashboard/stock" warn={alerts.length > 0} />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="p-5 xl:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold">Ventes par heure</p>
              <p className="text-xs text-muted">Aujourd'hui · service 11h – 23h</p>
            </div>
            <div className="flex gap-3 text-xs text-muted">
              {byChannel.map(({ c, n }) => (
                <span key={c} className="flex items-center gap-1.5">
                  <span className={cn("h-2 w-2 rounded-full", c === "table" ? "bg-brand" : c === "emporter" ? "bg-ink" : "bg-info")} />
                  {channelLabel[c]} <b className="text-ink tabular">{n}</b>
                </span>
              ))}
            </div>
          </div>
          <div className="mt-6 flex h-48 items-stretch gap-1.5 sm:gap-2.5">
            {byHour.map((v, i) => (
              <div key={i} className="group flex flex-1 flex-col items-center gap-2">
                <div className="relative w-full flex-1">
                  <div
                    className={cn("absolute inset-x-0 bottom-0 rounded-md transition-all", hours[i] === nowH ? "bg-brand" : v ? "bg-ink/85 group-hover:bg-ink" : "bg-line-2")}
                    style={{ height: `${Math.max(v / maxHour * 100, 3)}%` }}
                  />
                  {v > 0 && (
                    <span style={{ bottom: `calc(${Math.max(v / maxHour * 100, 3)}% + 6px)` }} className="pointer-events-none absolute left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-md bg-ink px-1.5 py-0.5 text-[11px] font-medium text-white opacity-0 transition group-hover:opacity-100">
                      {fcfa(v)}
                    </span>
                  )}
                </div>
                <span className={cn("text-[11px] tabular", hours[i] === nowH ? "font-semibold text-brand" : "text-muted")}>{hours[i]}h</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">Alertes stock</p>
            <Link href="/dashboard/stock" className="text-xs font-medium text-brand hover:underline">Gérer</Link>
          </div>
          {alerts.length === 0 ? (
            <p className="mt-6 text-sm text-muted">Tout est bon, aucune portion sous le seuil. ✅</p>
          ) : (
            <ul className="mt-3 divide-y divide-line">
              {alerts.slice(0, 6).map((s) => {
                const lvl = stockLevel(s);
                return (
                  <li key={s.id} className="flex items-center gap-3 py-2.5">
                    <span className={cn("grid h-8 w-8 place-items-center rounded-lg", lvl === "rupture" ? "bg-bad-50 text-bad" : "bg-warn-50 text-warn")}>
                      <AlertTriangle size={15} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{s.name}</p>
                      <p className="text-xs text-muted">Seuil : {s.alertThreshold} {s.unit}s</p>
                    </div>
                    <Badge tone={lvl === "rupture" ? "bad" : "warn"}>{lvl === "rupture" ? "Rupture" : `${s.quantity} restant${s.quantity > 1 ? "s" : ""}`}</Badge>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="p-5 xl:col-span-2">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">Dernières commandes</p>
            <Link href="/dashboard/commandes" className="inline-flex items-center gap-1 text-xs font-medium text-brand hover:underline">Tout voir <ArrowRight size={13} /></Link>
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="text-left text-xs text-muted">
                  <th className="py-2 font-medium">N°</th>
                  <th className="py-2 font-medium">Origine</th>
                  <th className="py-2 font-medium">Articles</th>
                  <th className="py-2 font-medium">Heure</th>
                  <th className="py-2 font-medium">Statut</th>
                  <th className="py-2 text-right font-medium">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {orders.slice(0, 6).map((o) => (
                  <tr key={o.id}>
                    <td className="py-3 font-semibold tabular">#{o.number}</td>
                    <td className="py-3">{o.tableName ?? channelLabel[o.channel]}{o.customerName && <span className="text-muted"> · {o.customerName}</span>}</td>
                    <td className="max-w-[200px] truncate py-3 text-muted">{o.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}</td>
                    <td className="py-3 text-muted tabular">{clock(o.createdAt)}</td>
                    <td className="py-3"><Badge tone={statusTone[o.status]} dot>{statusLabel[o.status]}</Badge></td>
                    <td className="py-3 text-right font-medium tabular">{fcfa(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="p-5">
          <p className="text-sm font-semibold">Plats les plus vendus</p>
          <p className="text-xs text-muted">Aujourd'hui</p>
          {top.length === 0 ? <p className="mt-6 text-sm text-muted">Pas encore de ventes.</p> : (
            <ul className="mt-4 space-y-3.5">
              {top.map((t, i) => (
                <li key={t.name}>
                  <div className="mb-1.5 flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2"><span className="w-4 text-xs text-muted tabular">{i + 1}</span><span className="font-medium">{t.name}</span></span>
                    <span className="text-muted tabular">{t.qty} vendus</span>
                  </div>
                  <div className="ml-6 h-1.5 overflow-hidden rounded-full bg-line-2">
                    <div className="h-full rounded-full bg-brand" style={{ width: `${(t.qty / topMax) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}

function Kpi({ icon: Icon, label, value, hint, href, accent, warn }: {
  icon: React.ComponentType<{ size?: number }>; label: string; value: string; hint: string; href?: string; accent?: boolean; warn?: boolean;
}) {
  const body = (
    <Card className={cn("group relative overflow-hidden p-5 transition", href && "hover:-translate-y-0.5 hover:shadow-pop", accent && "border-transparent bg-[#102d56] text-white")}>
      <div className="flex items-center justify-between">
        <span className={cn("grid h-9 w-9 place-items-center rounded-xl", accent ? "bg-white/10 text-white" : warn ? "bg-warn-50 text-warn" : "bg-line-2 text-ink-2")}><Icon size={17} /></span>
        {href && <ArrowUpRight size={16} className="text-muted transition group-hover:text-ink" />}
      </div>
      <p className={cn("mt-4 text-[13px]", accent ? "text-white/60" : "text-muted")}>{label}</p>
      <p className="mt-0.5 text-[26px] font-semibold tracking-tight tabular">{value}</p>
      <p className={cn("mt-1 text-xs", accent ? "text-white/60" : warn ? "text-warn" : "text-muted")}>{hint}</p>
      {accent && <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-brand/30 blur-2xl" />}
    </Card>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}
