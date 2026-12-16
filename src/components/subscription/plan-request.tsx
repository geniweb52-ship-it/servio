"use client";

import { useState } from "react";
import { Check, Clock, MessageCircle, Sparkles } from "lucide-react";
import { PaymentGlyph } from "@/components/orders/meta";
import { Button, Card, Segmented, toast } from "@/components/ui";
import { errorMessage } from "@/lib/api/client";
import { ALLINTECH_PAYMENT } from "@/lib/catalog";
import { requestPlan, usePlans } from "@/lib/services/subscription";
import { useServio } from "@/lib/store/restaurant";
import type { BillingCycle, PlanId } from "@/lib/types";
import { cn, fcfa, longDate } from "@/lib/utils";

/**
 * Choix de l'offre par le gérant. Aucun paiement en ligne : la demande part chez All-In-Tech,
 * le gérant règle par Wave, Orange Money ou en espèces, puis le super-admin active le compte.
 */
export function PlanRequest() {
  const sub = useServio((s) => s.subscription);
  const [cycle, setCycle] = useState<BillingCycle>(sub.requestedCycle ?? sub.cycle ?? "mensuel");
  const [busy, setBusy] = useState<PlanId | null>(null);
  const plans = usePlans();
  const requested = sub.requestedPlanId ? plans.find((p) => p.id === sub.requestedPlanId) : undefined;
  const requestedCycle = sub.requestedCycle ?? "mensuel";

  const choose = async (planId: PlanId) => {
    setBusy(planId);
    try {
      await requestPlan(planId, cycle);
      toast.success("Demande envoyée à All-In-Tech", { text: "Réglez le montant indiqué : votre compte sera activé dès réception du paiement." });
    } catch (e) {
      toast.error("La demande n'a pas pu être envoyée", { text: errorMessage(e) });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div>
      {requested && (
        <Card className="mb-6 border-brand/30 bg-brand-50/50 p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand text-white"><Clock size={20} /></span>
            <div className="min-w-0 flex-1">
              <p className="font-display text-lg font-bold text-navy">Demande envoyée · en attente du paiement</p>
              <p className="mt-1 text-sm text-ink-2">
                Offre <b>{requested.name}</b> ({requestedCycle === "annuel" ? "annuel" : "mensuel"}) :{" "}
                <b className="font-mono">{fcfa(requestedCycle === "annuel" ? requested.yearlyPrice : requested.monthlyPrice)}</b>
                {sub.requestedAt && <> · demandée le {longDate(sub.requestedAt)}</>}
              </p>
              <div className="mt-3 rounded-lg bg-white px-4 py-3 ring-1 ring-line">
                <p className="text-[13px] font-medium text-ink-2">Envoyez le montant par Wave ou Orange Money au</p>
                <a href={`tel:${ALLINTECH_PAYMENT.tel}`} className="mt-0.5 block font-mono text-[22px] font-bold tracking-tight text-navy">{ALLINTECH_PAYMENT.number}</a>
                <p className="text-[12.5px] text-muted">All-In-Tech · indiquez le nom de votre restaurant</p>
                <div className="mt-2.5 flex gap-2"><PaymentGlyph method="wave" size={28} /><PaymentGlyph method="orange_money" size={28} /></div>
              </div>
              <p className="mt-3 text-sm text-muted">
                Votre compte est activé dès que notre équipe a reçu le paiement. Vous pouvez aussi régler en espèces auprès d&apos;All-In-Tech.
              </p>
            </div>
          </div>
        </Card>
      )}

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-extrabold">{requested ? "Changer d'offre" : "Choisir votre offre"}</h2>
          <p className="text-sm text-muted">Tarifs en francs CFA, réglés auprès d&apos;All-In-Tech par Wave ou Orange Money au {ALLINTECH_PAYMENT.number}. Pas de paiement en ligne.</p>
        </div>
        <Segmented value={cycle} onChange={setCycle} options={[{ value: "mensuel", label: "Mensuel" }, { value: "annuel", label: "Annuel" }]} />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {plans.filter((p) => p.active).map((p) => {
          const isRequested = p.id === sub.requestedPlanId && cycle === requestedCycle;
          const isCurrent = p.id === sub.planId && sub.status === "actif" && sub.active !== false;
          return (
            <Card key={p.id} className={cn("relative flex flex-col p-6", isRequested && "border-brand ring-4 ring-brand/10")}>
              {p.highlighted && !isRequested && <span className="absolute -top-3 left-6 inline-flex items-center gap-1 rounded-full bg-navy px-3 py-1 text-xs font-bold text-white"><Sparkles size={12} /> Le plus choisi</span>}
              <p className="font-display text-lg font-extrabold">{p.name}</p>
              <p className="mt-1 text-sm text-muted">{p.description}</p>
              <p className="mt-5 font-display text-3xl font-extrabold tabular">
                {fcfa(cycle === "annuel" ? p.yearlyPrice : p.monthlyPrice)}
                <span className="text-sm font-semibold text-muted"> / {cycle === "annuel" ? "an" : "mois"}</span>
              </p>
              <ul className="my-6 space-y-2 text-sm">{p.features.map((f) => <li key={f} className="flex gap-2"><Check size={16} className="mt-0.5 shrink-0 text-ok" />{f}</li>)}</ul>
              <Button
                className="mt-auto" variant={isRequested || isCurrent ? "secondary" : "navy"}
                disabled={isRequested || isCurrent || busy !== null} loading={busy === p.id}
                onClick={() => choose(p.id)}
              >
                {isCurrent ? "Votre offre actuelle" : isRequested ? "Offre demandée" : <><MessageCircle size={16} /> Choisir cette offre</>}
              </Button>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
