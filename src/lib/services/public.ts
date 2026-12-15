import { IS_MOCK } from "@/lib/config";
import { http } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { local, useServio } from "@/lib/store/restaurant";
import type { Dish, MenuCategory, Order, Restaurant, StockItem, Table } from "@/lib/types";
import { mockDelay } from "./_shared";

/** Charge le menu public d'un restaurant (mini-site / QR). En démo, les données sont déjà locales. */
export async function loadPublicMenu(slug: string): Promise<boolean> {
  if (IS_MOCK) {
    await mockDelay(150);
    return useServio.getState().restaurant.slug === slug;
  }
  const data = await http.get<{ restaurant: Restaurant; categories: MenuCategory[]; dishes: (Dish & { available: boolean })[]; tables?: Table[] }>(endpoints.public.menu(slug));
  // Le serveur calcule la disponibilité : on la traduit en stock fictif minimal pour réutiliser la même logique d'affichage.
  const stock: StockItem[] = data.dishes.filter((d) => !d.available).map((d) => ({ id: `na_${d.id}`, name: d.name, unit: "portion", quantity: 0, alertThreshold: 0, unitCost: 0, category: "" }));
  local.replace({
    restaurant: data.restaurant, categories: data.categories, tables: data.tables ?? [], stock,
    dishes: data.dishes.map((d) => ({ ...d, recipe: d.available ? [] : [{ stockItemId: `na_${d.id}`, quantity: 1 }] })),
  });
  return true;
}

/** Suivi d'une commande par le client (sans compte). */
export async function fetchPublicOrder(id: string): Promise<Order | undefined> {
  if (IS_MOCK) return useServio.getState().orders.find((o) => o.id === id);
  const o = await http.get<Order>(endpoints.public.tracking(id));
  local.upsertOrder(o);
  return o;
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
