"use client";

import { CalendarClock, Check, Crown, ReceiptText, Sparkles } from "lucide-react";
import { PlanRequest } from "@/components/subscription/plan-request";
import { Require } from "@/components/layout/require";
import { PaymentGlyph } from "@/components/orders/meta";
import { Badge, Card, CardHeader, PageHeader, ProgressBar } from "@/components/ui";
import { ALLINTECH_PAYMENT } from "@/lib/catalog";
import { useMyInvoices, usePlans, type MyInvoice } from "@/lib/services/subscription";
import { useServio } from "@/lib/store/restaurant";
import { subscriptionStatusMeta } from "@/lib/domain/subscription";
import { fcfa, longDate, num, paymentLabel } from "@/lib/utils";

export default function SubscriptionPage() {
  return <Require perm="subscription.manage"><Subscription /></Require>;
}

function Subscription() {
  const sub = useServio((s) => s.subscription);
  const team = useServio((s) => s.team.filter((m) => m.active).length);
  const tables = useServio((s) => s.tables.length);
  const dishes = useServio((s) => s.dishes.length);
  const plans = usePlans();
  // Pendant l'essai gratuit, aucune offre n'est encore choisie. Prix et limites : ceux en vigueur chez All-In-Tech.
  const plan = sub.planId ? plans.find((p) => p.id === sub.planId) : undefined;
  const daysLeft = Math.max(0, Math.ceil((new Date(sub.renewsAt).getTime() - Date.now()) / 86_400_000));
  const st = subscriptionStatusMeta[sub.status];


  return (
    <div>
      <PageHeader title="Abonnement" subtitle={plan ? "Votre offre SERVIO, son renouvellement et son utilisation." : "Votre essai gratuit et le choix de votre offre."} />

      <div className="grid gap-4 xl:grid-cols-3">
        {!plan ? (
          <Card className="relative overflow-hidden border-navy-800 bg-navy text-white xl:col-span-2">
            <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-brand/25 blur-3xl" />
            <div className="relative p-6 sm:p-7">
              <div className="flex flex-wrap items-center gap-2">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-brand"><Sparkles size={20} /></span>
                <p className="font-display text-2xl font-extrabold">Essai gratuit</p>
                <Badge tone={st.tone} dot>{st.label}</Badge>
              </div>
              <p className="mt-2 text-white/65">Profitez de SERVIO sans payer. Avant la fin de l&apos;essai, choisissez votre offre ci-dessous et réglez auprès d&apos;All-In-Tech : votre compte est activé dès que le paiement est validé.</p>
              <div className="mt-6 flex flex-wrap items-end gap-x-8 gap-y-4">
                <div><p className="text-xs uppercase tracking-wider text-white/50">Temps restant</p><p className="font-display text-3xl font-extrabold tabular">{daysLeft} jour{daysLeft > 1 ? "s" : ""}</p></div>
                <div><p className="text-xs uppercase tracking-wider text-white/50">Fin de l&apos;essai</p><p className="flex items-center gap-2 font-semibold"><CalendarClock size={16} className="text-brand" /> {longDate(sub.renewsAt)}</p></div>
              </div>
            </div>
          </Card>
        ) : (
        <Card className="relative overflow-hidden border-navy-800 bg-navy text-white xl:col-span-2">
          <div className="pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full bg-brand/25 blur-3xl" />
          <div className="relative p-6 sm:p-7">
            <div className="flex flex-wrap items-center gap-2">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-brand"><Crown size={20} /></span>
              <p className="font-display text-2xl font-extrabold">Offre {plan.name}</p>
              <Badge tone={st.tone} dot>{st.label}</Badge>
            </div>
            <p className="mt-2 text-white/65">{plan.description}</p>
            <div className="mt-6 flex flex-wrap items-end gap-x-8 gap-y-4">
              <div><p className="text-xs uppercase tracking-wider text-white/50">Montant</p><p className="font-display text-3xl font-extrabold tabular">{fcfa(sub.cycle === "annuel" ? plan.yearlyPrice : plan.monthlyPrice)}<span className="text-base font-bold text-white/55"> / {sub.cycle === "annuel" ? "an" : "mois"}</span></p></div>
              <div><p className="text-xs uppercase tracking-wider text-white/50">Prochain renouvellement</p><p className="flex items-center gap-2 font-semibold"><CalendarClock size={16} className="text-brand" /> {longDate(sub.renewsAt)} · dans {daysLeft} j</p></div>
              <div><p className="text-xs uppercase tracking-wider text-white/50">Client depuis</p><p className="font-semibold">{longDate(sub.startedAt)}</p></div>
            </div>
            <ul className="mt-6 grid gap-2 sm:grid-cols-2">
              {plan.features.map((f) => <li key={f} className="flex items-center gap-2 text-sm text-white/85"><Check size={16} className="text-[#5be39a]" />{f}</li>)}
            </ul>
          </div>
        </Card>
        )}

        <Card>
          <CardHeader title="Utilisation" subtitle={plan ? "Limites de votre offre" : "Pendant l'essai"} />
          <div className="space-y-5 p-5">
            <Usage label="Utilisateurs actifs" used={team} max={plan?.limits.users ?? null} />
            <Usage label="Tables" used={tables} max={plan?.limits.tables ?? null} />
            <Usage label="Plats au menu" used={dishes} max={plan?.limits.dishes ?? null} />
            <div className="rounded-xl bg-canvas p-4 text-sm">
              <p className="font-semibold">Règlement</p>
              <p className="mt-1 text-muted">Par Wave ou Orange Money au <a href={`tel:${ALLINTECH_PAYMENT.tel}`} className="font-mono font-semibold text-navy">{ALLINTECH_PAYMENT.number}</a>, ou en espèces auprès d'All-In-Tech.</p>
              <div className="mt-3 flex gap-2"><PaymentGlyph method="wave" size={30} /><PaymentGlyph method="orange_money" size={30} /><PaymentGlyph method="especes" size={30} /></div>
            </div>
          </div>
        </Card>
      </div>

      <Payments />

      <div className="mt-10"><PlanRequest /></div>
    </div>
  );
}

function Usage({ label, used, max }: { label: string; used: number; max: number | null }) {
  const pct = max ? (used / max) * 100 : 8;
  return (
    <div>
      <div className="mb-1.5 flex justify-between text-sm"><span className="font-medium">{label}</span><span className="text-muted tabular">{num(used)} / {max === null ? "∞" : num(max)}</span></div>
      <ProgressBar value={pct} tone={pct >= 100 ? "bad" : pct >= 80 ? "warn" : "navy"} />
    </div>
  );
}

const INVOICE_STATUS: Record<MyInvoice["status"], { label: string; tone: "ok" | "warn" | "bad" | undefined }> = {
  payee: { label: "Payée", tone: "ok" },
  en_attente: { label: "En attente", tone: "warn" },
  en_retard: { label: "En retard", tone: "bad" },
  annulee: { label: "Annulée", tone: undefined },
};

/** Paiements reçus par All-In-Tech et enregistrés lors de l'activation du compte. */
function Payments() {
  const rows = useMyInvoices();
  const plans = usePlans();
  return (
    <Card className="mt-4">
      <CardHeader title="Historique des paiements" subtitle="Enregistrés par All-In-Tech à chaque activation" icon={<ReceiptText size={17} />} />
      <div className="p-5 pt-3">
        {rows === null ? <div className="h-16 animate-pulse rounded-xl bg-canvas" />
          : rows === "erreur" ? <p className="text-sm text-muted">Impossible de charger l&apos;historique pour le moment.</p>
          : rows.length === 0 ? <p className="text-sm text-muted">Aucun paiement enregistré pour l&apos;instant.</p>
          : (
            <ul className="divide-y divide-line">
              {rows.map((i) => {
                const st = INVOICE_STATUS[i.status];
                return (
                  <li key={i.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3 text-sm">
                    <span className="font-mono text-xs text-muted">{i.number}</span>
                    <span className="font-semibold">Offre {plans.find((p) => p.id === i.planId)?.name ?? i.planId}</span>
                    <span className="text-muted">{longDate(i.paidAt ?? i.issuedAt)}{i.method ? ` · ${paymentLabel[i.method]}` : ""}</span>
                    <span className="ml-auto font-semibold tabular">{fcfa(i.amount)}</span>
                    <Badge tone={st.tone}>{st.label}</Badge>
                  </li>
                );
              })}
            </ul>
          )}
      </div>
    </Card>
  );
}
