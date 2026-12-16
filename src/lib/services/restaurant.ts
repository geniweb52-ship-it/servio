import { IS_MOCK } from "@/lib/config";
import { http } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { demoState, local, useServio } from "@/lib/store/restaurant";
import type { Dish, MenuCategory, Order, Restaurant, Role, StaffMember, StockItem, StockMovement, Table } from "@/lib/types";
import { uid } from "@/lib/utils";
import { mockDelay, nowIso } from "./_shared";

/**
 * Charge les données de travail du restaurant depuis l'API (mode API uniquement) :
 * stock, menu, catégories, tables, commandes (en cours + du jour) et l'historique du stock pour qui le gère.
 * L'équipe est chargée pour le gérant seulement.
 */
export async function loadRestaurantData(role: Role) {
  if (IS_MOCK) return;
  const managesStock = role === "gerant" || role === "manager";
  const [stock, categories, dishes, tables, orders, movements, team] = await Promise.all([
    http.get<StockItem[]>(endpoints.stock.items),
    http.get<MenuCategory[]>(endpoints.menu.categories),
    http.get<Dish[]>(endpoints.menu.dishes),
    http.get<Table[]>(endpoints.tables.list),
    http.get<Order[]>(endpoints.orders.list),
    managesStock ? http.get<StockMovement[]>(endpoints.stock.allMovements) : Promise.resolve([] as StockMovement[]),
    role === "gerant" ? http.get<StaffMember[]>(endpoints.team.list) : Promise.resolve([] as StaffMember[]),
  ]);
  local.replace({
    stock, categories, tables, movements, orders, team,
    // L'API renvoie `image: null` pour un plat sans photo ; le frontend attend `undefined`.
    dishes: dishes.map((d) => ({ ...d, image: d.image ?? undefined })),
  });
}

export async function updateRestaurant(patch: Partial<Restaurant>) {
  if (IS_MOCK) { await mockDelay(); local.updateRestaurant(patch); return; }
  const r = await http.patch<Restaurant>(endpoints.restaurant.current, patch);
  local.updateRestaurant(r);
}

/** Ouverture / fermeture rapide du service (instantané dans l'interface). */
export async function setOpen(isOpen: boolean) {
  const prev = useServio.getState().restaurant.isOpen;
  local.updateRestaurant({ isOpen });
  if (IS_MOCK) return;
  try { await http.patch(endpoints.restaurant.current, { isOpen }); } catch (e) { local.updateRestaurant({ isOpen: prev }); throw e; }
}

/* ---------- Équipe ---------- */

/**
 * Ajoute ou modifie un membre. À l'ajout, l'API renvoie un mot de passe temporaire, affiché UNE fois au gérant
 * (la personne le change à sa première connexion).
 */
export async function saveMember(m: Omit<StaffMember, "id" | "createdAt"> & { id?: string }): Promise<{ temporaryPassword?: string }> {
  const existing = useServio.getState().team.find((x) => x.id === m.id);
  if (IS_MOCK) {
    await mockDelay();
    local.upsert("team", { ...existing, ...m, id: m.id ?? uid("u"), createdAt: existing?.createdAt ?? nowIso() } as StaffMember);
    return {};
  }
  if (!m.id || !existing) {
    const res = await http.post<{ member: StaffMember; temporaryPassword: string }>(endpoints.team.list, { name: m.name, email: m.email, phone: m.phone, role: m.role });
    local.upsert("team", res.member);
    return { temporaryPassword: res.temporaryPassword };
  }
  // N'envoie que ce qui change : le gérant peut modifier sa fiche sans toucher à son rôle ni à son accès.
  const patch: Partial<StaffMember> = { name: m.name, email: m.email, phone: m.phone };
  if (m.role !== existing.role) patch.role = m.role;
  if (m.active !== existing.active) patch.active = m.active;
  local.upsert("team", await http.patch<StaffMember>(endpoints.team.one(m.id), patch));
  return {};
}

/** Mot de passe oublié par un employé : nouveau mot de passe temporaire. */
export async function resetMemberPassword(id: string): Promise<string> {
  if (IS_MOCK) { await mockDelay(); return "demo-demo-demo"; }
  const res = await http.post<{ temporaryPassword: string }>(endpoints.team.resetPassword(id));
  local.upsert("team", { ...useServio.getState().team.find((x) => x.id === id)!, mustChangePassword: true });
  return res.temporaryPassword;
}

export async function removeMember(id: string) {
  if (IS_MOCK) { await mockDelay(); local.remove("team", id); return; }
  await http.delete(endpoints.team.one(id));
  local.remove("team", id);
}

/* ---------- Démo ---------- */

export function resetDemo() {
  useServio.setState(demoState());
}
