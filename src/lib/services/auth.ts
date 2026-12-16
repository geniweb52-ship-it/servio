import { IS_MOCK } from "@/lib/config";
import { ApiError, http } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { useSession, type SessionUser } from "@/lib/auth/session";
import { local, useServio } from "@/lib/store/restaurant";
import { loadRestaurantData } from "./restaurant";
import type { Restaurant, Role, Subscription } from "@/lib/types";
import { mockDelay } from "./_shared";

/** Comptes de démonstration (mode démo uniquement). */
export const demoAccounts: { role: Role; name: string; email: string }[] = [
  { role: "gerant", name: "Fatou Diop", email: "gerant@chezfatou.sn" },
  { role: "manager", name: "Mamadou Sarr", email: "mamadou@chezfatou.sn" },
  { role: "caissier", name: "Aminata Fall", email: "caisse@chezfatou.sn" },
  { role: "cuisine", name: "Cheikh Ndiaye", email: "cuisine@chezfatou.sn" },
  { role: "super_admin", name: "Admin All-In-Tech", email: "admin@allintech.sn" },
];

/**
 * Résultat d'une connexion : session ouverte, ou étape de double authentification (super-admin).
 * `setup` : première connexion, l'authentificateur est à configurer ; `verify` : code à saisir.
 */
export type LoginResult =
  | { kind: "ok"; user: SessionUser }
  | { kind: "mfa"; step: "setup" | "verify"; challenge: string };

export async function login(email: string, password: string): Promise<LoginResult> {
  if (IS_MOCK) {
    await mockDelay(600);
    const acc = demoAccounts.find((a) => a.email.toLowerCase() === email.trim().toLowerCase());
    if (!acc) throw new Error("Aucun compte de démonstration avec cet email. Choisissez un profil ci-dessous.");
    if (!password) throw new Error("Saisissez un mot de passe (n'importe lequel en démo).");
    const user: SessionUser = {
      id: `u_${acc.role}`, name: acc.name, email: acc.email, role: acc.role,
      ...(acc.role !== "super_admin" ? { restaurantId: "rest_1", restaurantName: "Chez Fatou" } : {}),
    };
    useSession.getState().setSession(user, null);
    return { kind: "ok", user };
  }
  const res = await http.post<{ accessToken: string; user: SessionUser } | { mfa: "setup" | "verify"; challenge: string }>(endpoints.auth.login, { email, password });
  if ("mfa" in res) return { kind: "mfa", step: res.mfa, challenge: res.challenge };
  return { kind: "ok", user: await openSession(res) };
}

async function openSession(res: { accessToken: string; user: SessionUser }) {
  useSession.getState().setSession(res.user, res.accessToken);
  await loadMe();
  return useSession.getState().user ?? res.user;
}

/* ---------- Double authentification (super-admin) ---------- */

/** Secret à scanner dans Google Authenticator, Microsoft Authenticator… (`uri` → QR code). */
export function mfaSetup(challenge: string) {
  return http.post<{ secret: string; uri: string }>(endpoints.auth.mfaSetup, { challenge });
}

/** Active l'authentificateur ; renvoie les 10 codes de secours (affichés une seule fois). */
export function mfaConfirm(challenge: string, code: string) {
  return http.post<{ recoveryCodes: string[] }>(endpoints.auth.mfaConfirm, { challenge, code });
}

export async function mfaVerify(challenge: string, proof: { code: string } | { recoveryCode: string }): Promise<SessionUser> {
  return openSession(await http.post<{ accessToken: string; user: SessionUser }>(endpoints.auth.mfaVerify, { challenge, ...proof }));
}

export function mfaStatus() {
  return http.get<{ enabled: boolean; recoveryCodesLeft: number }>(endpoints.auth.mfaStatus);
}

export function newRecoveryCodes() {
  return http.post<{ recoveryCodes: string[] }>(endpoints.auth.recoveryCodes);
}

/** Changer son mot de passe (le super-admin confirme avec son code). Les autres appareils sont déconnectés. */
export async function changePassword(input: { currentPassword: string; newPassword: string; code?: string }) {
  const res = await http.post<{ accessToken: string; user: SessionUser }>(endpoints.auth.password, input);
  useSession.getState().setSession(res.user, res.accessToken);
  return res.user;
}

/* ---------- Mode support d'All-In-Tech (lecture seule) ---------- */

const SUPPORT_RETURN_KEY = "servio-support-return";

/**
 * Ouvre l'espace d'un restaurant en lecture seule : la session super-admin est mise de côté
 * dans cet onglet, puis restaurée par `exitSupport()`.
 */
export async function enterSupport(session: { accessToken: string; user: SessionUser }) {
  const current = useSession.getState();
  if (current.user && current.token) sessionStorage.setItem(SUPPORT_RETURN_KEY, JSON.stringify({ user: current.user, token: current.token }));
  resetRestaurantData();
  await openSession(session);
}

export function exitSupport(): boolean {
  const saved = sessionStorage.getItem(SUPPORT_RETURN_KEY);
  sessionStorage.removeItem(SUPPORT_RETURN_KEY);
  resetRestaurantData();
  if (!saved) { useSession.getState().clear(); return false; }
  const { user, token } = JSON.parse(saved) as { user: SessionUser; token: string };
  useSession.getState().setSession(user, token);
  return true;
}

function resetRestaurantData() {
  if (IS_MOCK) return;
  useServio.setState(useServio.getInitialState(), true);
  useServio.persist.clearStorage();
}

interface MeResponse {
  user: SessionUser;
  restaurant: Restaurant | null;
  subscription: Subscription | null;
}

/**
 * Charge le profil de l'utilisateur connecté (restaurant + abonnement) dans le store.
 * Appelé après connexion/inscription et au rechargement d'une page protégée.
 * Si le jeton est expiré ou le compte désactivé (401), la session est fermée.
 */
export async function loadMe(): Promise<SessionUser | null> {
  if (IS_MOCK) return useSession.getState().user;
  try {
    const me = await http.get<MeResponse>(endpoints.auth.me);
    useSession.getState().setSession(me.user, useSession.getState().token);
    if (me.restaurant) {
      local.replace({ restaurant: me.restaurant, ...(me.subscription ? { subscription: me.subscription } : {}) });
      // Abonnement bloqué : l'API refuserait ces lectures (402), l'écran de fin d'essai s'affiche à la place.
      // (le mode support d'All-In-Tech, en lecture seule, voit les données même d'un espace bloqué)
      if (me.subscription?.active !== false || me.user.support) await loadRestaurantData(me.user.role);
    }
    return me.user;
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) { logout(); return null; }
    throw e;
  }
}

export interface SignupInput {
  restaurantName: string;
  type: string;
  city: string;
  ownerName: string;
  phone: string;
  email: string;
  password: string;
}

/**
 * Inscription. En mode API : crée le restaurant, le compte gérant et l'essai gratuit,
 * puis ouvre directement la session (renvoie l'utilisateur connecté).
 */
export async function signup(input: SignupInput): Promise<SessionUser | null> {
  if (IS_MOCK) {
    await mockDelay(900);
    return null;
  }
  const res = await http.post<{ accessToken: string; user: SessionUser }>(endpoints.auth.register, input);
  useSession.getState().setSession(res.user, res.accessToken);
  await loadMe();
  return res.user;
}

export function logout() {
  useSession.getState().clear();
  // En mode API, on vide aussi les données du restaurant gardées dans l'onglet.
  resetRestaurantData();
  if (typeof sessionStorage !== "undefined") sessionStorage.removeItem(SUPPORT_RETURN_KEY);
}
