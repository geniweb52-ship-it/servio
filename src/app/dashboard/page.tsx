"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AlertTriangle, ArrowRight, Boxes, ChefHat, Monitor, ReceiptText, ShoppingBag, TrendingUp, Wallet } from "lucide-react";
import { Donut, RankBars, SalesArea, SERIES } from "@/components/charts";
import {
  Badge, Card, CardHeader, DataTable, DishImage, EmptyState, LinkButton, PageHeader, Segmented, Skeleton, StatCard,
} from "@/components/ui";
import { can } from "@/lib/auth/roles";
import { useSession } from "@/lib/auth/session";
import { isActive, itemsCount, summary } from "@/lib/domain/orders";
import { byChannel, byHour, todayStats, topDishes } from "@/lib/domain/stats";
import { stockLevel, stockValue, unitLabel } from "@/lib/domain/stock";
import { useAsync, useNow } from "@/lib/hooks";
import { getSalesReport } from "@/lib/services/reports";
import { useServio } from "@/lib/store/restaurant";
import type { Order } from "@/lib/types";
import { channelLabel, clock, cn, fcfa, num, orderOrigin, statusLabel, statusTone, variation } from "@/lib/utils";

export default function Overview() {
  useNow(60_000);
  const user = useSession((s) => s.user);
  const orders = useServio((s) => s.orders);
  const stock = useServio((s) => s.stock);
  const dishes = useServio((s) => s.dishes);
  const [range, setRange] = useState<"jour" | "semaine">("jour");
  const week = useAsync(() => getSalesReport(7), []);

  const today = todayStats(orders);
  const active = orders.filter(isActive);
  const alerts = stock.filter((s) => stockLevel(s) !== "ok").sort((a, b) => a.quantity / Math.max(a.alertThreshold, 1) - b.quantity / Math.max(b.alertThreshold, 1));
  const value = stockValue(stock);
  const channels = byChannel(today.orders);
  const top = topDishes(today.orders, 5);
  const hours = byHour(today.orders, 11, 23);
  const nowH = new Date().getHours();

  const yesterday = week.data?.days.at(-2);

  const chart = useMemo(() => {
    if (range === "jour") return hours.filter((h) => h.hour <= Math.max(nowH, 14)).map((h) => ({ label: h.label, value: h.revenue, orders: h.orders }));
    return (week.data?.days ?? []).map((d) => ({
      label: new Date(d.date).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric" }),
      value: d.revenue, orders: d.orders,
    }));
  }, [range, hours, nowH, week.data]);

  const h = new Date().getHours();
  const greeting = h < 12 ? "Bonjour" : h < 18 ? "Bon après-midi" : "Bonsoir";
  const firstName = user?.name.split(" ")[0] ?? "";

  return (
    <div>
      <PageHeader
        title={`${greeting} ${firstName}`}
        subtitle={<>Voici l'activité du jour, <span className="capitalize">{new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" })}</span>.</>}
        actions={<>
          <LinkButton href="/cuisine" variant="secondary" size="sm"><ChefHat size={16} /> Cuisine</LinkButton>
          {can(user?.role, "pos.use") && <LinkButton href="/caisse" size="sm"><Monitor size={16} /> Ouvrir la caisse</LinkButton>}
        </>}
      />

      <div className="grid grid-cols-2 gap-3 lg:gap-4 xl:grid-cols-4">
        <StatCard tone="navy" icon={Wallet} label="Chiffre d'affaires du jour" value={fcfa(today.revenue)}
          hint={yesterday ? `Hier sur la journée : ${fcfa(yesterday.revenue)}` : `${today.count} commandes`} />
        <StatCard icon={ReceiptText} label="Commandes" value={num(today.count)} href="/dashboard/commandes"
          hint={active.length ? <><b className="text-brand-700">{active.length}</b> en cours</> : "aucune en cours"} />
        <StatCard icon={TrendingUp} label="Panier moyen" value={fcfa(today.average)}
          delta={yesterday?.orders ? variation(today.average, yesterday.revenue / yesterday.orders) : undefined} hint="vs hier" />
        <StatCard icon={Boxes} label="Valeur du stock" value={fcfa(value)} href="/dashboard/stock"
          tone={alerts.some((a) => stockLevel(a) === "rupture") ? "bad" : alerts.length ? "warn" : "default"}
          hint={alerts.length ? `${alerts.length} article${alerts.length > 1 ? "s" : ""} en alerte` : "aucune alerte"} />
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader
            title="Évolution des ventes"
            subtitle={range === "jour" ? "Aujourd'hui, par heure" : "7 derniers jours"}
            action={<Segmented size="sm" value={range} onChange={setRange} options={[{ value: "jour", label: "Aujourd'hui" }, { value: "semaine", label: "7 jours" }]} />}
          />
          <div className="px-2 pb-4 pt-4 sm:px-4">
            {range === "semaine" && week.status === "loading" && !week.data ? <Skeleton className="mx-3 h-[260px]" /> : <SalesArea data={chart} />}
          </div>
        </Card>

        <Card>
          <CardHeader title="Répartition par canal" subtitle="Commandes du jour" />
          <div className="p-5">
            <Donut
              centerLabel="commandes"
              data={[
                { name: "Sur place", value: channels.table + channels.comptoir, color: SERIES[0] },
                { name: "À emporter", value: channels.emporter, color: SERIES[1] },
                { name: "Livraison", value: channels.livraison, color: SERIES[2] },
              ]}
            />
          </div>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="overflow-hidden xl:col-span-2">
          <CardHeader
            title="Commandes récentes"
            subtitle="Mises à jour en temps réel"
            action={<Link href="/dashboard/commandes" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-700 hover:underline">Tout voir <ArrowRight size={14} /></Link>}
          />
          <div className="mt-3">
            <RecentOrders orders={orders.slice(0, 6)} />
          </div>
        </Card>

        <div className="grid gap-4">
          <Card>
            <CardHeader
              title="Alertes stock"
              icon={<AlertTriangle size={17} />}
              action={<Link href="/dashboard/stock" className="text-sm font-semibold text-brand-700 hover:underline">Gérer</Link>}
            />
            {alerts.length === 0 ? (
              <EmptyState compact icon={<Boxes size={20} />} title="Tout est en ordre" text="Aucun article sous son seuil d'alerte." />
            ) : (
              <ul className="mt-2 divide-y divide-line px-5 pb-3">
                {alerts.slice(0, 4).map((s) => {
                  const lvl = stockLevel(s);
                  return (
                    <li key={s.id} className="flex items-center gap-3 py-2.5">
                      <span className={cn("h-2 w-2 shrink-0 rounded-full", lvl === "rupture" ? "bg-bad" : "bg-warn")} />
                      <p className="min-w-0 flex-1 truncate text-sm font-medium">{s.name}</p>
                      <Badge tone={lvl === "rupture" ? "bad" : "warn"}>
                        {lvl === "rupture" ? "Rupture" : `${num(s.quantity)} ${unitLabel(s.unit, s.quantity)}`}
                      </Badge>
                    </li>
                  );
                })}
                {alerts.length > 4 && <li className="pt-2.5 text-xs text-muted">+ {alerts.length - 4} autre(s)</li>}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader title="Plats les plus vendus" subtitle="Aujourd'hui" />
            <div className="p-5">
              {top.length === 0 ? <p className="text-sm text-muted">Pas encore de ventes aujourd'hui.</p> : (
                <RankBars
                  format={(v) => `${num(v)} vendus`}
                  items={top.map((t) => {
                    const d = dishes.find((x) => x.id === t.dishId);
                    return { key: t.dishId, label: t.name, value: t.quantity, media: <DishImage name={t.name} image={d?.image} className="h-9 w-9 shrink-0" rounded="rounded-lg" /> };
                  })}
                />
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}

function RecentOrders({ orders }: { orders: Order[] }) {
  return (
    <DataTable
      rows={orders}
      rowKey={(o) => o.id}
      empty={<EmptyState compact icon={<ShoppingBag size={20} />} title="Aucune commande" text="Les commandes du jour s'afficheront ici." />}
      columns={[
        { key: "n", header: "N°", cell: (o) => <span className="font-semibold tabular">#{o.number}</span> },
        { key: "o", header: "Origine", cell: (o) => <span className="font-medium">{orderOrigin(o)}</span> },
        { key: "i", header: "Articles", cell: (o) => <span className="block max-w-[220px] truncate text-muted">{summary(o)}</span> },
        { key: "h", header: "Heure", cell: (o) => <span className="text-muted tabular">{clock(o.createdAt)}</span> },
        { key: "s", header: "Statut", cell: (o) => <Badge tone={statusTone[o.status]} dot>{statusLabel[o.status]}</Badge> },
        { key: "t", header: "Total", align: "right", cell: (o) => <span className="font-semibold tabular">{fcfa(o.total)}</span> },
      ]}
      mobile={(o) => (
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">#{o.number} · {orderOrigin(o)}</p>
            <p className="truncate text-xs text-muted">{clock(o.createdAt)} · {itemsCount(o)} article(s) · {channelLabel[o.channel]}</p>
          </div>
          <div className="text-right">
            <p className="text-sm font-semibold tabular">{fcfa(o.total)}</p>
            <Badge size="sm" tone={statusTone[o.status]}>{statusLabel[o.status]}</Badge>
          </div>
        </div>
      )}
    />
  );
}
