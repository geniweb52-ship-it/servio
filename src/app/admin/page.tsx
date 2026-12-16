"use client";

import Link from "next/link";
import { AlertTriangle, ArrowRight, BadgeCheck, Bug, Clock, Coins, Lock, ReceiptText, RefreshCw, ShieldAlert, Store, TrendingUp } from "lucide-react";
import { Button, Card, CardHeader, EmptyState, PageHeader, PageSkeleton, StatCard } from "@/components/ui";
import { LoadError, dateTime, planName, relativeDays, stateMeta, useLoad } from "@/components/admin/shared";
import { getOverview, type RestaurantState } from "@/lib/services/admin";
import { cn, fcfa, num, variation } from "@/lib/utils";

const STATE_ORDER: RestaurantState[] = ["essai", "actif", "essai_termine", "echu", "suspendu", "archive"];

/** Vue d'ensemble : l'essentiel de la plateforme et ce qui demande une action aujourd'hui. */
export default function AdminOverviewPage() {
  const { data, error, loading, reload } = useLoad(getOverview, []);

  if (error && !data) return <LoadError error={error} onRetry={reload} />;
  if (!data) return <PageSkeleton />;

  const { revenue, restaurants, orders, users, todo, health, signups, recentAudit } = data;
  const todoCount = todo.requests.length + todo.trialsEnding.length + todo.renewals.length;
  const thisWeek = signups.at(-1)?.count ?? 0;
  const eightWeeks = signups.reduce((s, w) => s + w.count, 0);

  return (
    <>
      <PageHeader
        title="Vue d'ensemble"
        subtitle="Les chiffres de la plateforme et les actions qui vous attendent."
        actions={<Button variant="secondary" size="sm" onClick={() => void reload()} loading={loading}><RefreshCw size={15} /> Actualiser</Button>}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard tone="navy" label="Encaissé ce mois-ci" value={fcfa(revenue.thisMonth)} icon={Coins}
          delta={revenue.lastMonth ? variation(revenue.thisMonth, revenue.lastMonth) : undefined}
          hint={`${revenue.invoicesThisMonth} paiement(s) · mois dernier ${fcfa(revenue.lastMonth)}`} href="/admin/paiements" />
        <StatCard label="Revenu mensuel récurrent" value={fcfa(revenue.mrr)} icon={TrendingUp} hint="abonnements payés en cours, ramenés au mois" />
        <StatCard label="Restaurants payants" value={`${restaurants.states.actif} / ${restaurants.total}`} icon={Store}
          hint={`${restaurants.states.essai} en essai`} href="/admin/restaurants" />
        <StatCard label="Commandes aujourd'hui" value={num(orders.today)} icon={ReceiptText}
          hint={`${fcfa(orders.volumeToday)} · ${users.active24h}/${users.total} comptes actifs en 24 h`} />
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardHeader title="À faire" subtitle={todoCount ? `${todoCount} point(s) à traiter` : "Rien en attente"} icon={<BadgeCheck size={18} />} />
          {todoCount === 0 ? (
            <EmptyState compact icon={<BadgeCheck size={20} />} title="Tout est à jour" text="Aucun paiement à valider, aucun essai ne se termine dans les 24 h." />
          ) : (
            <ul className="divide-y divide-line">
              {todo.requests.map((r) => (
                <TodoRow key={`req-${r.id}`} href={`/admin/restaurants/${r.id}`} tone="brand" icon={<Coins size={16} />}
                  title={r.name} text={`Demande l'offre ${planName[r.planId]}${r.cycle ? ` (${r.cycle})` : ""} · à encaisser puis valider`} meta={r.requestedAt ? relativeDays(r.requestedAt) : ""} />
              ))}
              {todo.trialsEnding.map((r) => (
                <TodoRow key={`trial-${r.id}`} href={`/admin/restaurants/${r.id}`} tone="warn" icon={<Clock size={16} />}
                  title={r.name} text="Essai gratuit bientôt terminé : relancer le gérant" meta={relativeDays(r.renewsAt)} />
              ))}
              {todo.renewals.map((r) => (
                <TodoRow key={`ren-${r.id}`} href={`/admin/restaurants/${r.id}`} tone="info" icon={<RefreshCw size={16} />}
                  title={r.name} text={`Renouvellement ${r.plan ?? ""} à prévoir`} meta={relativeDays(r.renewsAt)} />
              ))}
            </ul>
          )}
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader title="Restaurants par état" subtitle={`${restaurants.total} hors archives · ${thisWeek} inscription(s) cette semaine, ${eightWeeks} en 8 semaines`} />
            <div className="grid grid-cols-2 gap-2 p-5 pt-0 sm:grid-cols-3">
              {STATE_ORDER.map((s) => (
                <Link key={s} href={`/admin/restaurants?state=${s}`} className="rounded-xl border border-line px-3 py-2.5 transition hover:border-brand/40 hover:bg-brand-50/30">
                  <p className="font-display text-xl font-extrabold tabular text-ink">{restaurants.states[s]}</p>
                  <p className="text-xs text-muted">{stateMeta[s].label}</p>
                </Link>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader title="Santé de la plateforme" icon={<ShieldAlert size={18} />} />
            <div className="space-y-2 p-5 pt-0">
              <HealthRow href="/admin/erreurs" icon={<Bug size={16} />} label="Erreurs non résolues" value={health.openErrors} bad={health.openErrors > 0} />
              <HealthRow href="/admin/securite" icon={<AlertTriangle size={16} />} label="Connexions échouées (24 h)" value={health.failedLogins24h} bad={health.failedLogins24h > 20} />
              <HealthRow href="/admin/securite" icon={<Lock size={16} />} label="Adresses verrouillées" value={health.lockedAccounts} bad={health.lockedAccounts > 0} />
            </div>
          </Card>
        </div>
      </div>

      <Card className="mt-5">
        <CardHeader title="Dernières actions" subtitle="Journal de l'espace All-In-Tech" action={<Link href="/admin/journal" className="text-sm font-semibold text-brand-700 hover:underline">Tout voir</Link>} />
        {recentAudit.length === 0 ? (
          <EmptyState compact icon={<ReceiptText size={20} />} title="Aucune action enregistrée" />
        ) : (
          <ul className="divide-y divide-line">
            {recentAudit.map((a) => (
              <li key={a.id} className="flex flex-col gap-0.5 px-5 py-3 sm:flex-row sm:items-center sm:gap-4">
                <span className="w-40 shrink-0 text-xs text-muted">{dateTime(a.at)}</span>
                <span className="min-w-0 flex-1 text-sm text-ink">{a.summary}</span>
                <span className="text-xs font-medium text-ink-2">{a.actorName}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}

function TodoRow({ href, icon, title, text, meta, tone }: { href: string; icon: React.ReactNode; title: string; text: string; meta: string; tone: "brand" | "warn" | "info" }) {
  return (
    <li>
      <Link href={href} className="flex items-center gap-3 px-5 py-3 transition hover:bg-canvas">
        <span className={cn("grid h-9 w-9 shrink-0 place-items-center rounded-xl",
          tone === "brand" ? "bg-brand-50 text-brand-700" : tone === "warn" ? "bg-warn-50 text-warn" : "bg-info-50 text-info")}>{icon}</span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-ink">{title}</span>
          <span className="block truncate text-xs text-muted">{text}</span>
        </span>
        <span className="shrink-0 text-xs font-medium text-ink-2">{meta}</span>
        <ArrowRight size={15} className="shrink-0 text-subtle" />
      </Link>
    </li>
  );
}

function HealthRow({ href, icon, label, value, bad }: { href: string; icon: React.ReactNode; label: string; value: number; bad: boolean }) {
  return (
    <Link href={href} className="flex items-center gap-3 rounded-xl border border-line px-3 py-2.5 transition hover:bg-canvas">
      <span className={cn("grid h-8 w-8 place-items-center rounded-lg", bad ? "bg-bad-50 text-bad" : "bg-ok-50 text-ok")}>{icon}</span>
      <span className="flex-1 text-sm text-ink-2">{label}</span>
      <span className={cn("font-display text-lg font-extrabold tabular", bad ? "text-bad" : "text-ink")}>{value}</span>
    </Link>
  );
}
