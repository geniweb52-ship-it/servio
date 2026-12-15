import { IS_MOCK } from "@/lib/config";
import { http } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { usePlatform, type PlatformSettings } from "@/lib/store/platform";
import type { Plan, PlatformRestaurant, PlatformUser, SubscriptionStatus } from "@/lib/types";
import { slugify, uid } from "@/lib/utils";
import { mockDelay, nowIso } from "./_shared";

const set = usePlatform.setState;

export interface NewRestaurantInput {
  name: string;
  type: PlatformRestaurant["type"];
  city: string;
  ownerName: string;
  ownerPhone: string;
  ownerEmail: string;
  planId: Plan["id"];
  cycle: "mensuel" | "annuel";
  trial: boolean;
}

export async function createRestaurant(input: NewRestaurantInput): Promise<PlatformRestaurant> {
  if (IS_MOCK) {
    await mockDelay(700);
    const trialDays = usePlatform.getState().settings.trialDays;
    const r: PlatformRestaurant = {
      id: uid("rest"), name: input.name, slug: slugify(input.name), type: input.type, city: input.city,
      ownerName: input.ownerName, ownerPhone: input.ownerPhone, ownerEmail: input.ownerEmail,
      subscription: {
        planId: input.planId, cycle: input.cycle, status: input.trial ? "essai" : "actif", startedAt: nowIso(),
        renewsAt: new Date(Date.now() + (input.trial ? trialDays : input.cycle === "annuel" ? 365 : 30) * 86_400_000).toISOString(),
      },
      monthlyRevenue: 0, ordersThisMonth: 0, usersCount: 1, createdAt: nowIso(), lastActiveAt: nowIso(),
    };
    const owner: PlatformUser = {
      id: uid("pu"), name: input.ownerName, email: input.ownerEmail, phone: input.ownerPhone, role: "gerant",
      restaurantId: r.id, restaurantName: r.name, active: true, lastSeenAt: nowIso(), createdAt: nowIso(),
    };
    set((s) => ({ restaurants: [r, ...s.restaurants], users: [owner, ...s.users] }));
    return r;
  }
  const r = await http.post<PlatformRestaurant>(endpoints.admin.restaurants, input);
  set((s) => ({ restaurants: [r, ...s.restaurants] }));
  return r;
}

export async function setSubscriptionStatus(restaurantId: string, status: SubscriptionStatus) {
  if (!IS_MOCK) await http.patch(endpoints.admin.restaurant(restaurantId), { subscriptionStatus: status });
  else await mockDelay();
  set((s) => ({
    restaurants: s.restaurants.map((r) => (r.id === restaurantId ? { ...r, subscription: { ...r.subscription, status } } : r)),
    users: s.users.map((u) => (u.restaurantId === restaurantId ? { ...u, active: status !== "suspendu" && status !== "resilie" } : u)),
  }));
}

export async function changePlan(restaurantId: string, planId: Plan["id"]) {
  if (!IS_MOCK) await http.patch(endpoints.admin.restaurant(restaurantId), { planId });
  else await mockDelay();
  set((s) => ({ restaurants: s.restaurants.map((r) => (r.id === restaurantId ? { ...r, subscription: { ...r.subscription, planId } } : r)) }));
}

export async function savePlan(plan: Plan) {
  if (!IS_MOCK) await http.patch(endpoints.admin.plan(plan.id), plan);
  else await mockDelay();
  set((s) => ({ plans: s.plans.map((p) => (p.id === plan.id ? plan : p)) }));
}

export async function setUserActive(userId: string, active: boolean) {
  if (!IS_MOCK) await http.patch(endpoints.admin.user(userId), { active });
  else await mockDelay();
  set((s) => ({ users: s.users.map((u) => (u.id === userId ? { ...u, active } : u)) }));
}

export async function markInvoicePaid(invoiceId: string) {
  if (IS_MOCK) await mockDelay();
  else throw new Error("Endpoint de paiement des factures non défini dans le contrat backend.");
  set((s) => ({ invoices: s.invoices.map((i) => (i.id === invoiceId ? { ...i, status: "payee", paidAt: nowIso(), method: "wave" } : i)) }));
}

export async function saveSettings(settings: PlatformSettings) {
  if (!IS_MOCK) await http.patch(endpoints.admin.settings, settings);
  else await mockDelay();
  set({ settings });
}
