import { IS_MOCK } from "@/lib/config";
import { ApiError, http } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { local, useServio } from "@/lib/store/restaurant";
import type { Dish, MenuCategory, Order, Restaurant, StockItem, Table } from "@/lib/types";
import { mockDelay } from "./_shared";

export type PublicMenuStatus = "ok" | "introuvable" | "indisponible" | "erreur";

type PublicDish = Omit<Dish, "recipe"> & { available: boolean; maxQty: number | null };
type PublicRestaurant = Omit<Restaurant, "managerCanManageTables" | "lateAfterMinutes">;

/**
 * Charge le menu public d'un restaurant (mini-site / QR) et le place dans le store local.
 * Le serveur ne révèle ni le stock ni les recettes : il donne pour chaque plat `maxQty`
 * (portions encore possibles, plafonnées ; null = illimité). On le traduit en un ingrédient
 * fictif par plat, pour que l'affichage (« épuisé », quantité max) reste le même qu'en démo.
 */
export async function loadPublicMenu(slug: string, tableId?: string): Promise<PublicMenuStatus> {
  if (IS_MOCK) {
    await mockDelay(150);
    return useServio.getState().restaurant.slug === slug ? "ok" : "introuvable";
  }
  try {
    const url = endpoints.public.menu(slug) + (tableId ? `?table=${encodeURIComponent(tableId)}` : "");
    const data = await http.get<{ restaurant: PublicRestaurant; categories: MenuCategory[]; dishes: PublicDish[]; tables: Table[] }>(url);
    const stock: StockItem[] = data.dishes
      .filter((d) => d.maxQty !== null)
      .map((d) => ({ id: `cap_${d.id}`, name: d.name, unit: "portion", quantity: d.maxQty ?? 0, alertThreshold: 0, unitCost: 0, category: "" }));
    local.replace({
      restaurant: { managerCanManageTables: false, lateAfterMinutes: 20, ...data.restaurant },
      categories: data.categories,
      tables: data.tables,
      stock,
      dishes: data.dishes.map(({ maxQty, ...d }) => ({ ...d, recipe: maxQty === null ? [] : [{ stockItemId: `cap_${d.id}`, quantity: 1 }] })),
    });
    return "ok";
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return "introuvable";
    if (e instanceof ApiError && e.status === 403) return "indisponible";
    return "erreur";
  }
}

/** Suivi d'une commande par le client (sans compte). Met aussi à jour les infos du restaurant affichées. */
export async function fetchPublicOrder(id: string): Promise<Order | undefined> {
  if (IS_MOCK) return useServio.getState().orders.find((o) => o.id === id);
  try {
    const { order, restaurant } = await http.get<{ order: Order; restaurant: Pick<Restaurant, "name" | "slug" | "phone" | "logoColor"> }>(endpoints.public.tracking(id));
    local.upsertOrder(order);
    local.updateRestaurant(restaurant);
    return order;
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) return undefined;
    throw e;
  }
}

/* ---------- Mémoire locale du client (sur son appareil) ---------- */

export interface SavedCustomer { name: string; phone: string; address: string }

export function loadCustomer(): SavedCustomer {
  try { return { name: "", phone: "", address: "", ...JSON.parse(localStorage.getItem("servio-customer") || "{}") }; } catch { return { name: "", phone: "", address: "" }; }
}
export function saveCustomer(c: SavedCustomer) {
  localStorage.setItem("servio-customer", JSON.stringify(c));
}
export function rememberOrder(slug: string, id: string) {
  localStorage.setItem(`servio-last-order-${slug}`, JSON.stringify({ id, at: Date.now() }));
}
export function lastOrder(slug: string): string | null {
  try {
    const v = JSON.parse(localStorage.getItem(`servio-last-order-${slug}`) || "null");
    return v && Date.now() - v.at < 4 * 3600_000 ? v.id : null;
  } catch { return null; }
}
