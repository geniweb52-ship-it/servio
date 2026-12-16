"use client";

import { useEffect, useState } from "react";
import { BadgeCheck } from "lucide-react";
import { Button, Field, Modal, Segmented, Select, toast } from "@/components/ui";
import { errorMessage } from "@/lib/api/client";
import { activateRestaurant, listPlans, type AdminPlan } from "@/lib/services/admin";
import type { BillingCycle, PaymentMethod, PlanId } from "@/lib/types";
import { fcfa } from "@/lib/utils";
import { methodName } from "./shared";

/**
 * Paiement reçu hors application (Wave, Orange Money, espèces) → l'offre est activée,
 * la période prolongée et une facture payée enregistrée. Montant = prix de l'offre en vigueur.
 */
export function ActivateModal({ restaurant, onClose, onDone }: {
  restaurant: { id: string; name: string; requestedPlanId?: PlanId | null; requestedCycle?: BillingCycle | null } | null;
  onClose: () => void; onDone: () => void;
}) {
  const [plans, setPlans] = useState<AdminPlan[]>([]);
  const [planId, setPlanId] = useState<PlanId>("pro");
  const [cycle, setCycle] = useState<BillingCycle>("mensuel");
  const [method, setMethod] = useState<PaymentMethod>("wave");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!restaurant) return;
    setPlanId(restaurant.requestedPlanId ?? "pro");
    setCycle(restaurant.requestedCycle ?? "mensuel");
    setMethod("wave");
    listPlans().then(setPlans).catch(() => setPlans([]));
  }, [restaurant]);

  const plan = plans.find((p) => p.id === planId);
  const amount = plan ? (cycle === "annuel" ? plan.yearlyPrice : plan.monthlyPrice) : null;

  const submit = async () => {
    if (!restaurant) return;
    setBusy(true);
    try {
      const res = await activateRestaurant(restaurant.id, { planId, cycle, method });
      toast.success(`${restaurant.name} est activé`, { text: `Facture ${res.invoice.number} · ${fcfa(res.invoice.amount)}` });
      onDone();
      onClose();
    } catch (e) {
      toast.error("Activation impossible", { text: errorMessage(e) });
    } finally { setBusy(false); }
  };

  return (
    <Modal
      open={!!restaurant} onClose={onClose} icon={<BadgeCheck size={20} />}
      title={`Valider le paiement de ${restaurant?.name ?? ""}`}
      description="À faire uniquement après avoir reçu l'argent. Le compte est activé immédiatement et une facture payée est créée."
      footer={<><Button variant="secondary" onClick={onClose}>Annuler</Button><Button onClick={() => void submit()} loading={busy} disabled={!plan}>Confirmer le paiement</Button></>}
    >
      <div className="space-y-4">
        <Field label="Offre payée">
          <Select value={planId} onChange={(e) => setPlanId(e.target.value as PlanId)}>
            {plans.filter((p) => p.active || p.id === planId).map((p) => <option key={p.id} value={p.id}>{p.name} — {fcfa(p.monthlyPrice)} / mois</option>)}
          </Select>
        </Field>
        <Field label="Durée payée">
          <Segmented full value={cycle} onChange={setCycle} options={[{ value: "mensuel", label: "1 mois" }, { value: "annuel", label: "12 mois" }]} />
        </Field>
        <Field label="Reçu par">
          <Segmented full value={method} onChange={setMethod} options={(["wave", "orange_money", "especes"] as const).map((m) => ({ value: m, label: methodName[m] }))} />
        </Field>
        <div className="flex items-center justify-between rounded-xl bg-canvas px-4 py-3">
          <span className="text-sm text-muted">Montant à avoir reçu</span>
          <span className="font-display text-xl font-extrabold tabular text-ink">{amount === null ? "…" : fcfa(amount)}</span>
        </div>
        {restaurant?.requestedPlanId && (restaurant.requestedPlanId !== planId || (restaurant.requestedCycle ?? "mensuel") !== cycle) && (
          <p className="text-xs font-medium text-warn">Différent de ce que le gérant a demandé : vérifiez le montant reçu.</p>
        )}
      </div>
    </Modal>
  );
}
