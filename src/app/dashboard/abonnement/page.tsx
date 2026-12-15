"use client";

import { useState } from "react";
import { CalendarClock, Check, CreditCard, Crown, MessageCircle, Sparkles } from "lucide-react";
import { Require } from "@/components/layout/require";
import { PaymentGlyph } from "@/components/orders/meta";
import { Badge, Button, Card, CardHeader, PageHeader, ProgressBar, Segmented, toast } from "@/components/ui";
import { PLAN_CATALOG, planById } from "@/lib/catalog";
import { useServio } from "@/lib/store/restaurant";
import { subscriptionStatusMeta } from "@/lib/domain/subscription";
import { cn, fcfa, longDate, num } from "@/lib/utils";


export default function SubscriptionPage() {
  return <Require perm="subscription.manage"><Subscription /></Require>;
}

function Subscription() {
  const sub = useServio((s) => s.subscription);
  const team = useServio((s) => s.team.filter((m) => m.active).length);
  const tables = useServio((s) => s.tables.length);
  const dishes = useServio((s) => s.dishes.length);
  const [cycle, setCycle] = useState<"mensuel" | "annuel">(sub.cycle);
  const plan = planById(sub.planId)!;
  const daysLeft = Math.max(0, Math.ceil((new Date(sub.renewsAt).getTime() - Date.now()) / 86_400_000));
  const st = subscriptionStatusMeta[sub.status];

  // Le changement d'offre passe par l'équipe All-In-Tech (paiement en ligne hors V1).
  const contact = (planName: string) => toast.info("Demande transmise", { text: `L'équipe SERVIO vous contactera pour passer à l'offre ${planName}.` });

  return (
    <div>
      <PageHeader title="Abonnement" subtitle="Votre offre SERVIO, son renouvellement et son utilisation." />

      <div className="grid gap-4 xl:grid-cols-3">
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

        <Card>
          <CardHeader title="Utilisation" subtitle="Limites de votre offre" />
          <div className="space-y-5 p-5">
            <Usage label="Utilisateurs actifs" used={team} max={plan.limits.users} />
            <Usage label="Tables" used={tables} max={plan.limits.tables} />
            <Usage label="Plats au menu" used={dishes} max={plan.limits.dishes} />
            <div className="rounded-xl bg-canvas p-4 text-sm">
              <p className="font-semibold">Règlement</p>
              <p className="mt-1 text-muted">Paiement par Wave, Orange Money ou espèces auprès d'All-In-Tech.</p>
              <div className="mt-3 flex gap-2"><PaymentGlyph method="wave" size={30} /><PaymentGlyph method="orange_money" size={30} /><PaymentGlyph method="especes" size={30} /></div>
            </div>
          </div>
        </Card>
      </div>

      <div className="mb-4 mt-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div><h2 className="font-display text-xl font-extrabold">Changer d'offre</h2><p className="text-sm text-muted">Tarifs en francs CFA, réglés auprès d'All-In-Tech.</p></div>
        <Segmented value={cycle} onChange={setCycle} options={[{ value: "mensuel", label: "Mensuel" }, { value: "annuel", label: "Annuel · -17 %" }]} />
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {PLAN_CATALOG.map((p) => {
          const current = p.id === sub.planId;
          return (
            <Card key={p.id} className={cn("relative flex flex-col p-6", p.highlighted && "border-brand ring-4 ring-brand/10")}>
              {p.highlighted && <span className="absolute -top-3 left-6 inline-flex items-center gap-1 rounded-full bg-brand px-3 py-1 text-xs font-bold text-white shadow-brand"><Sparkles size={12} /> Le plus choisi</span>}
              <p className="font-display text-lg font-extrabold">{p.name}</p>
              <p className="mt-1 text-sm text-muted">{p.description}</p>
              <p className="mt-5 font-display text-3xl font-extrabold tabular">{fcfa(cycle === "annuel" ? Math.round(p.yearlyPrice / 12) : p.monthlyPrice)}<span className="text-sm font-semibold text-muted"> / mois</span></p>
              {cycle === "annuel" && <p className="text-xs text-muted">soit {fcfa(p.yearlyPrice)} par an</p>}
              <ul className="my-6 space-y-2 text-sm">{p.features.map((f) => <li key={f} className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-ok" />{f}</li>)}</ul>
              <Button className="mt-auto" variant={current ? "secondary" : p.highlighted ? "primary" : "navy"} disabled={current} onClick={() => contact(p.name)}>
                {current ? "Votre offre actuelle" : <><MessageCircle size={16} /> Demander ce changement</>}
              </Button>
            </Card>
          );
        })}
      </div>
      <p className="mt-4 flex items-center gap-2 text-xs text-muted"><CreditCard size={14} /> Le paiement en ligne de l'abonnement n'est pas disponible dans cette version.</p>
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
