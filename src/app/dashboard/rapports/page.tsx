"use client";

import { useState } from "react";
import { AlertCircle, CalendarDays, Download, ReceiptText, TrendingUp, Trophy, Wallet } from "lucide-react";
import { Bars, Donut, RankBars, SalesArea, SERIES } from "@/components/charts";
import { Require } from "@/components/layout/require";
import { Button, Card, CardHeader, DataTable, EmptyState, PageHeader, Segmented, Skeleton, StatCard } from "@/components/ui";
import { sumChannels } from "@/lib/domain/stats";
import { useAsync } from "@/lib/hooks";
import { getSalesReport, type ReportRange } from "@/lib/services/reports";
import type { SalesReport } from "@/lib/types";
import { fcfa, longDate, num, paymentLabel, shortDate, variation } from "@/lib/utils";

export default function ReportsPage() {
  return <Require perm="reports.view"><Reports /></Require>;
}

function Reports() {
  const [range, setRange] = useState<ReportRange>(30);
  const report = useAsync(() => getSalesReport(range), [range]);

  return (
    <div>
      <PageHeader
        title="Rapports & statistiques"
        subtitle={report.data ? `Du ${longDate(report.data.from)} au ${longDate(report.data.to)}` : "Performance de votre restaurant"}
        actions={<>
          <Segmented value={range} onChange={setRange} options={[{ value: 7, label: "7 jours" }, { value: 30, label: "30 jours" }, { value: 90, label: "90 jours" }]} />
          <Button variant="secondary" disabled={!report.data} onClick={() => report.data && exportCsv(report.data)}><Download size={16} /> Exporter</Button>
        </>}
      />

      {report.status === "error" && !report.data ? (
        <Card><EmptyState icon={<AlertCircle size={22} />} title="Impossible de charger le rapport" text={report.error} action={<Button onClick={report.reload}>Réessayer</Button>} /></Card>
      ) : !report.data ? (
        <ReportSkeleton />
      ) : (
        <div className={report.status === "loading" ? "pointer-events-none opacity-60 transition-opacity" : "transition-opacity"}>
          <ReportView r={report.data} range={range} />
        </div>
      )}
    </div>
  );
}

function ReportView({ r, range }: { r: SalesReport; range: ReportRange }) {
  const best = [...r.days].sort((a, b) => b.revenue - a.revenue)[0];
  const channels = sumChannels(r.days);
  const prevAvg = r.previousOrders ? r.previousRevenue / r.previousOrders : 0;
  const totalQty = r.topDishes.reduce((s, d) => s + d.quantity, 0);
  const daily = r.days.map((d) => ({
    label: range === 7 ? new Date(d.date).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric" }) : shortDate(d.date),
    value: d.revenue, orders: d.orders,
  }));
  const byWeekday = ["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."].map((label, i) => {
    const days = r.days.filter((d) => (new Date(d.date).getDay() + 6) % 7 === i);
    return { label, value: days.length ? days.reduce((s, d) => s + d.revenue, 0) / days.length : 0 };
  });

  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:gap-4 xl:grid-cols-4">
        <StatCard tone="navy" icon={Wallet} label="Chiffre d'affaires" value={fcfa(r.revenue)} delta={variation(r.revenue, r.previousRevenue)} hint="vs période précédente" />
        <StatCard icon={ReceiptText} label="Commandes" value={num(r.orders)} delta={variation(r.orders, r.previousOrders)} hint={`${num(Math.round(r.orders / r.days.length))} / jour`} />
        <StatCard icon={TrendingUp} label="Panier moyen" value={fcfa(r.averageTicket)} delta={variation(r.averageTicket, prevAvg)} hint="vs période précédente" />
        <StatCard icon={Trophy} label="Meilleure journée" value={best ? fcfa(best.revenue) : "—"} hint={best ? new Date(best.date).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "short" }) : undefined} />
      </div>

      <Card className="mt-4">
        <CardHeader title="Évolution du chiffre d'affaires" subtitle="Par jour" icon={<CalendarDays size={17} />} />
        <div className="px-2 pb-4 pt-4 sm:px-4"><SalesArea data={daily} height={280} /></div>
      </Card>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card>
          <CardHeader title="Ventes par canal" subtitle="Nombre de commandes" />
          <div className="p-5">
            <Donut centerLabel="commandes" data={[
              { name: "Sur place", value: channels.table + channels.comptoir, color: SERIES[0] },
              { name: "À emporter", value: channels.emporter, color: SERIES[1] },
              { name: "Livraison", value: channels.livraison, color: SERIES[2] },
            ]} />
          </div>
        </Card>
        <Card>
          <CardHeader title="Moyens de paiement" subtitle="Montants encaissés" />
          <div className="p-5">
            <Donut centerLabel="encaissé" format={fcfa} data={[
              { name: paymentLabel.especes, value: r.byPayment.especes, color: SERIES[0] },
              { name: paymentLabel.wave, value: r.byPayment.wave, color: SERIES[2] },
              { name: paymentLabel.orange_money, value: r.byPayment.orange_money, color: SERIES[1] },
              { name: paymentLabel.carte, value: r.byPayment.carte, color: SERIES[3] },
            ]} />
          </div>
        </Card>
        <Card>
          <CardHeader title="Jours les plus forts" subtitle="CA moyen par jour de la semaine" />
          <div className="px-2 pb-4 pt-3 sm:px-4"><Bars data={byWeekday} height={220} label="CA moyen" /></div>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-5">
        <Card className="xl:col-span-2">
          <CardHeader title="Heures d'affluence" subtitle="Chiffre d'affaires par heure" />
          <div className="px-2 pb-4 pt-3 sm:px-4"><Bars data={r.byHour.map((h) => ({ label: `${h.hour}h`, value: h.revenue }))} height={260} label="CA" color={SERIES[1]} /></div>
        </Card>
        <Card className="overflow-hidden xl:col-span-3">
          <CardHeader title="Plats les plus vendus" subtitle={`${num(totalQty)} plats vendus sur la période`} />
          <div className="mt-3">
            <div className="hidden md:block"><DataTable
              rows={r.topDishes.slice(0, 8)}
              rowKey={(d) => d.dishId}
              columns={[
                { key: "r", header: "#", cell: (d) => <span className="font-bold text-muted tabular">{r.topDishes.indexOf(d) + 1}</span> },
                { key: "n", header: "Plat", cell: (d) => <span className="font-semibold">{d.name}</span> },
                { key: "q", header: "Quantité", align: "right", cell: (d) => <span className="tabular">{num(d.quantity)}</span> },
                { key: "p", header: "Part", align: "right", cell: (d) => <span className="text-muted tabular">{totalQty ? Math.round((d.quantity / totalQty) * 100) : 0} %</span> },
                { key: "c", header: "Chiffre d'affaires", align: "right", cell: (d) => <span className="font-semibold tabular">{fcfa(d.revenue)}</span> },
              ]}
              mobile={() => null}
            /></div>
            <div className="p-5 md:hidden">
              <RankBars format={(v) => num(v)} items={r.topDishes.slice(0, 6).map((d) => ({ key: d.dishId, label: d.name, value: d.quantity }))} sub={(i) => fcfa(r.topDishes[i].revenue)} />
            </div>
          </div>
        </Card>
      </div>
    </>
  );
}

function ReportSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:gap-4 xl:grid-cols-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[118px] rounded-2xl" />)}</div>
      <Skeleton className="h-[360px] rounded-2xl" />
      <div className="grid gap-4 xl:grid-cols-3">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-72 rounded-2xl" />)}</div>
    </div>
  );
}

function exportCsv(r: SalesReport) {
  const lines = [
    ["Date", "Chiffre d'affaires (F)", "Commandes", "Sur place", "Comptoir", "À emporter", "Livraison"].join(";"),
    ...r.days.map((d) => [d.date, d.revenue, d.orders, d.byChannel.table, d.byChannel.comptoir, d.byChannel.emporter, d.byChannel.livraison].join(";")),
  ];
  const blob = new Blob(["﻿" + lines.join("\n")], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `servio-ventes-${r.from}-${r.to}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}
