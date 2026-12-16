import { IS_MOCK } from "@/lib/config";
import { http } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { local, useServio } from "@/lib/store/restaurant";
import { useEffect, useState } from "react";
import { PLAN_CATALOG } from "@/lib/catalog";
import type { BillingCycle, PaymentMethod, Plan, PlanId, Subscription } from "@/lib/types";
import { mockDelay, nowIso } from "./_shared";

/**
 * Le gérant choisit son offre. Pas de paiement en ligne : il règle auprès d'All-In-Tech
 * (Wave, Orange Money, espèces) et le compte est activé par le super-admin après réception.
 */
export async function requestPlan(planId: PlanId, cycle: BillingCycle): Promise<Subscription> {
  if (IS_MOCK) {
    await mockDelay();
    const sub = { ...useServio.getState().subscription, requestedPlanId: planId, requestedCycle: cycle, requestedAt: nowIso() };
    local.replace({ subscription: sub });
    return sub;
  }
  const sub = await http.post<Subscription>(endpoints.subscription.request, { planId, cycle });
  local.replace({ subscription: sub });
  return sub;
}

/* ---------- Offres en vigueur (prix fixés par All-In-Tech) ---------- */

interface ApiPlan extends Omit<Plan, "limits"> { maxUsers: number | null; maxTables: number | null; maxDishes: number | null }
let plansCache: Plan[] | null = null;

/** Offres et prix actuels lus sur l'API (repli : catalogue intégré, ou mode démo). */
export function usePlans(): Plan[] {
  const [plans, setPlans] = useState<Plan[]>(plansCache ?? PLAN_CATALOG);
  useEffect(() => {
    if (IS_MOCK || plansCache) return;
    http.get<ApiPlan[]>(endpoints.plans)
      .then((rows) => {
        plansCache = rows.map(({ maxUsers, maxTables, maxDishes, ...p }) => ({ ...p, limits: { users: maxUsers, tables: maxTables, dishes: maxDishes } }));
        setPlans(plansCache);
      })
      .catch(() => { /* le catalogue intégré reste affiché */ });
  }, []);
  return plans;
}

/* ---------- Paiements du restaurant (enregistrés par All-In-Tech) ---------- */

export interface MyInvoice {
  id: string;
  number: string;
  planId: PlanId;
  amount: number;
  status: "payee" | "en_attente" | "en_retard" | "annulee";
  method?: PaymentMethod;
  issuedAt: string;
  paidAt?: string;
  cancelReason?: string;
}

/** Historique des paiements (mode démo : vide). `null` pendant le chargement, `"erreur"` si l'API ne répond pas. */
export function useMyInvoices(): MyInvoice[] | null | "erreur" {
  const [rows, setRows] = useState<MyInvoice[] | null | "erreur">(IS_MOCK ? [] : null);
  useEffect(() => {
    if (IS_MOCK) return;
    http.get<MyInvoice[]>(endpoints.subscription.invoices).then(setRows).catch(() => setRows("erreur"));
  }, []);
  return rows;
}
