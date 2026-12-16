import { http } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import type { SessionUser } from "@/lib/auth/session";
import type { BillingCycle, PaymentMethod, PlanId, Role, Subscription } from "@/lib/types";

/**
 * Espace All-In-Tech (super-admin). Toutes ces routes exigent un jeton obtenu
 * avec la double authentification ; elles n'existent pas en mode démo.
 */

export type RestaurantState = "essai" | "essai_termine" | "actif" | "echu" | "suspendu" | "archive";
export type RestaurantFilter = RestaurantState | "tous" | "a_valider" | "bloques";

export interface Paged<T> { items: T[]; total: number; page: number; pageSize: number }

export interface AdminRestaurant {
  id: string;
  name: string;
  slug: string;
  type: string;
  city: string;
  phone: string;
  isOpen: boolean;
  createdAt: string;
  archivedAt: string | null;
  state: RestaurantState;
  owner: { name: string; email: string; phone: string } | null;
  usersCount: number;
  ordersCount: number;
  lastOrderAt: string | null;
  subscription: (Subscription & { plan?: { name: string } | null }) | null;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  active: boolean;
  lastSeenAt: string | null;
  createdAt: string;
  mustChangePassword: boolean;
  restaurantId: string | null;
  restaurant: { id: string; name: string; slug: string; archivedAt: string | null } | null;
  locked: boolean;
  mfaEnabled?: boolean;
}

export interface AuditEntry {
  id: string;
  at: string;
  actorId: string | null;
  actorName: string;
  actorRole: string | null;
  action: string;
  summary: string;
  targetType: string | null;
  targetId: string | null;
  restaurantId: string | null;
  restaurantName?: string | null;
  ip: string | null;
}

export interface AdminInvoice {
  id: string;
  number: string;
  restaurantId: string;
  planId: PlanId;
  amount: number;
  status: "payee" | "annulee" | "en_attente" | "en_retard";
  method: PaymentMethod | null;
  issuedAt: string;
  paidAt: string | null;
  cancelledAt: string | null;
  cancelReason: string | null;
  restaurant?: { id: string; name: string; slug: string };
  plan?: { name: string };
}

export interface RestaurantDetail {
  restaurant: {
    id: string; name: string; slug: string; type: string; tagline: string; phone: string; address: string; city: string;
    logoColor: string; isOpen: boolean; createdAt: string; archivedAt: string | null;
  };
  state: RestaurantState;
  subscription: (Subscription & { plan: AdminPlan | null }) | null;
  invoices: AdminInvoice[];
  team: (Omit<AdminUser, "restaurant" | "restaurantId">)[];
  counts: { dishes: number; tables: number; stockItems: number; orders: number; categories: number };
  activity: { orders30d: number; revenue30d: number; lastOrderAt: string | null };
  audit: AuditEntry[];
}

export interface AdminPlan {
  id: PlanId;
  name: string;
  monthlyPrice: number;
  yearlyPrice: number;
  description: string;
  features: string[];
  maxUsers: number | null;
  maxTables: number | null;
  maxDishes: number | null;
  highlighted: boolean;
  active: boolean;
  subscribers?: number;
}

export interface Overview {
  restaurants: { total: number; states: Record<RestaurantState, number> };
  revenue: { thisMonth: number; invoicesThisMonth: number; lastMonth: number; mrr: number };
  orders: { today: number; volumeToday: number };
  users: { total: number; active24h: number };
  todo: {
    requests: { id: string; name: string; planId: PlanId; cycle: BillingCycle | null; requestedAt: string | null }[];
    trialsEnding: { id: string; name: string; renewsAt: string }[];
    renewals: { id: string; name: string; renewsAt: string; plan: string | null }[];
  };
  health: { openErrors: number; failedLogins24h: number; lockedAccounts: number };
  signups: { weekStart: string; count: number }[];
  recentAudit: AuditEntry[];
}

export interface SystemInfo {
  api: { version: string; environment: string; node: string; startedAt: string; uptimeSeconds: number; memoryMb: { rss: number; heapUsed: number } };
  database: { status: string; latencyMs: number; version: string; sizeMb: number; migrations: { name: string; appliedAt: string | null }[] };
  counts: Record<string, number>;
  security: { adminsActive: number; adminsWithMfa: number; mfaRequired: boolean; loginLockAfter: number; rateLimitPerMinute: number };
}

export interface LoginAttempt {
  id: string; at: string; email: string; userId: string | null; success: boolean;
  reason: "ok" | "mauvais_identifiants" | "verrouille" | "code_2fa_incorrect"; ip: string | null; userAgent: string | null;
}

export interface SecurityOverview {
  stats: { failures24h: number; successes24h: number; suspiciousIps24h: number; locked: number };
  locked: { email: string; failures: number; lastAt: string }[];
  attempts: LoginAttempt[];
  admins: { id: string; name: string; email: string; active: boolean; lastSeenAt: string | null; mustChangePassword: boolean; mfaEnabled: boolean; recoveryCodesLeft: number }[];
}

export interface ErrorEntry {
  id: string; fingerprint: string; source: "api" | "web"; status: number | null; method: string | null; path: string | null;
  message: string; stack?: string | null; count: number; firstAt: string; lastAt: string;
  lastUserId: string | null; lastRestaurantId: string | null; restaurantName?: string | null; lastRequestId: string | null;
  userAgent: string | null; resolvedAt: string | null; resolvedBy: string | null;
}

/* ---------- Vue d'ensemble et système ---------- */

export const getOverview = () => http.get<Overview>(endpoints.admin.overview);
export const getSystem = () => http.get<SystemInfo>(endpoints.admin.system);

/* ---------- Restaurants ---------- */

export const listRestaurants = (q: { q?: string; state?: RestaurantFilter; page?: number }) =>
  http.get<Paged<AdminRestaurant> & { counts: Record<RestaurantFilter, number> }>(endpoints.admin.restaurants, q);
export const getRestaurant = (id: string) => http.get<RestaurantDetail>(endpoints.admin.restaurant(id));
export const updateRestaurant = (id: string, data: Partial<Pick<RestaurantDetail["restaurant"], "name" | "slug" | "type" | "city" | "phone" | "address" | "tagline">>) =>
  http.patch(endpoints.admin.restaurant(id), data);

/** Paiement reçu hors application → l'offre est activée et une facture payée est enregistrée. */
export const activateRestaurant = (id: string, input: { planId: PlanId; cycle: BillingCycle; method: PaymentMethod }) =>
  http.post<{ subscription: Subscription; invoice: AdminInvoice }>(endpoints.admin.activate(id), input);
export const suspendRestaurant = (id: string, reason?: string) => http.post<Subscription>(endpoints.admin.suspend(id), { reason });
export const reactivateRestaurant = (id: string) => http.post<Subscription>(endpoints.admin.reactivate(id));
export const extendRestaurant = (id: string, days: number) => http.post<Subscription>(endpoints.admin.extend(id), { days });
export const changeRestaurantPlan = (id: string, planId: PlanId, cycle: BillingCycle) => http.post<Subscription>(endpoints.admin.changePlan(id), { planId, cycle });
export const archiveRestaurant = (id: string, reason?: string) => http.post(endpoints.admin.archive(id), { reason });
export const restoreRestaurant = (id: string) => http.post(endpoints.admin.restore(id));
/** Session support d'une heure, en lecture seule ; exige un code de l'application d'authentification. */
export const startSupportSession = (id: string, code: string) =>
  http.post<{ accessToken: string; user: SessionUser }>(endpoints.admin.support(id), { code });

/* ---------- Comptes ---------- */

export type UserStatusFilter = "tous" | "actifs" | "desactives" | "verrouilles" | "mot_de_passe_temporaire";
export const listUsers = (q: { q?: string; role?: Role | "tous"; status?: UserStatusFilter; page?: number }) =>
  http.get<Paged<AdminUser> & { counts: Partial<Record<Role | "locked", number>> }>(endpoints.admin.users, q);
export const updateUser = (id: string, data: Partial<{ name: string; email: string; phone: string; role: Exclude<Role, "super_admin">; active: boolean }>) =>
  http.patch<AdminUser>(endpoints.admin.user(id), data);
export const resetUserPassword = (id: string) => http.post<{ temporaryPassword: string }>(endpoints.admin.resetPassword(id));
export const revokeUserSessions = (id: string) => http.post(endpoints.admin.revokeSessions(id));
export const unlockUser = (id: string) => http.post(endpoints.admin.unlockUser(id));
export const resetUserMfa = (id: string) => http.post(endpoints.admin.resetMfa(id));
export const createAdmin = (data: { name: string; email: string; phone?: string }) =>
  http.post<{ user: { id: string; email: string }; temporaryPassword: string }>(endpoints.admin.admins, data);

/* ---------- Factures et offres ---------- */

export interface InvoiceQuery { from?: string; to?: string; status?: "payee" | "annulee" | "tous"; method?: PaymentMethod | "tous"; q?: string; page?: number }
export const listInvoices = (q: InvoiceQuery) =>
  http.get<Paged<AdminInvoice> & { totals: { paidAmount: number; paidCount: number; byMethod: { method: PaymentMethod | null; amount: number; count: number }[] } }>(endpoints.admin.invoices, { ...q });
export const exportInvoices = (q: InvoiceQuery) => http.download(endpoints.admin.invoicesExport, { ...q, page: undefined });
export const cancelInvoice = (id: string, reason: string) => http.post<AdminInvoice>(endpoints.admin.cancelInvoice(id), { reason });
export const listPlans = () => http.get<AdminPlan[]>(endpoints.admin.plans);
export const updatePlan = (id: PlanId, data: Partial<Omit<AdminPlan, "id" | "subscribers">>) => http.patch<AdminPlan>(endpoints.admin.plan(id), data);

/* ---------- Sécurité, journal, erreurs ---------- */

export const getSecurity = (q: { only?: "echecs" | "toutes"; email?: string }) => http.get<SecurityOverview>(endpoints.admin.security, q);
export const unlockEmail = (email: string) => http.post(endpoints.admin.unlockEmail, { email });
export const listAudit = (q: { action?: string; restaurantId?: string; q?: string; page?: number }) =>
  http.get<Paged<AuditEntry> & { actions: string[] }>(endpoints.admin.audit, q);
export const listErrors = (q: { state?: "ouvertes" | "resolues" | "toutes"; source?: "api" | "web" | "toutes"; page?: number }) =>
  http.get<Paged<ErrorEntry> & { counts: { open: number; open24h: number } }>(endpoints.admin.errors, q);
export const getError = (id: string) => http.get<ErrorEntry>(endpoints.admin.error(id));
export const resolveError = (id: string) => http.post<ErrorEntry>(endpoints.admin.resolveError(id));
export const reopenError = (id: string) => http.post<ErrorEntry>(endpoints.admin.reopenError(id));
