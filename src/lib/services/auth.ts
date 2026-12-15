import { IS_MOCK } from "@/lib/config";
import { http } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { useSession, type SessionUser } from "@/lib/auth/session";
import type { Role } from "@/lib/types";
import { mockDelay } from "./_shared";

/** Comptes de démonstration (mode démo uniquement). */
export const demoAccounts: { role: Role; name: string; email: string }[] = [
  { role: "gerant", name: "Fatou Diop", email: "gerant@chezfatou.sn" },
  { role: "manager", name: "Mamadou Sarr", email: "mamadou@chezfatou.sn" },
  { role: "caissier", name: "Aminata Fall", email: "caisse@chezfatou.sn" },
  { role: "cuisine", name: "Cheikh Ndiaye", email: "cuisine@chezfatou.sn" },
  { role: "super_admin", name: "Admin All-In-Tech", email: "admin@allintech.sn" },
];

export async function login(email: string, password: string): Promise<SessionUser> {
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
    return user;
  }
  const res = await http.post<{ accessToken: string; user: SessionUser }>(endpoints.auth.login, { email, password });
  useSession.getState().setSession(res.user, res.accessToken);
  return res.user;
}

export interface SignupInput {
  restaurantName: string;
  type: string;
  city: string;
  ownerName: string;
  phone: string;
  email: string;
  password: string;
  planId: string;
}

export async function signup(input: SignupInput): Promise<void> {
  if (IS_MOCK) {
    await mockDelay(900);
    return;
  }
  await http.post(endpoints.auth.register, input);
}

export function logout() {
  useSession.getState().clear();
}
