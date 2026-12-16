import { IS_MOCK } from "@/lib/config";
import { http } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { local, useServio } from "@/lib/store/restaurant";
import type { Dish, MenuCategory, Table } from "@/lib/types";
import { uid } from "@/lib/utils";
import { mockDelay } from "./_shared";

/* ---------- Plats ---------- */

export async function saveDish(dish: Omit<Dish, "id"> & { id?: string }) {
  if (IS_MOCK) { await mockDelay(); const saved = { ...dish, id: dish.id ?? uid("d") }; local.upsert("dishes", saved); return saved; }
  const res = dish.id ? await http.patch<Dish>(endpoints.menu.dish(dish.id), dish) : await http.post<Dish>(endpoints.menu.dishes, dish);
  const saved = { ...res, image: res.image ?? undefined }; // l'API renvoie null pour « pas de photo »
  local.upsert("dishes", saved);
  return saved;
}

export async function toggleDish(id: string) {
  const dish = useServio.getState().dishes.find((d) => d.id === id);
  if (!dish) return;
  local.upsert("dishes", { ...dish, active: !dish.active }); // optimiste
  if (IS_MOCK) return;
  try { await http.patch(endpoints.menu.dish(id), { active: !dish.active }); } catch (e) { local.upsert("dishes", dish); throw e; }
}

export async function deleteDish(id: string) {
  if (IS_MOCK) { await mockDelay(); local.remove("dishes", id); return; }
  await http.delete(endpoints.menu.dish(id));
  local.remove("dishes", id);
}

export async function addCategory(name: string) {
  const position = useServio.getState().categories.length;
  if (IS_MOCK) { await mockDelay(); const c = { id: uid("c"), name, position }; local.upsert("categories", c); return c; }
  const c = await http.post<MenuCategory>(endpoints.menu.categories, { name, position });
  local.upsert("categories", c);
  return c;
}

/* ---------- Tables ---------- */

export async function saveTable(t: Omit<Table, "id"> & { id?: string }) {
  if (IS_MOCK) { await mockDelay(); const saved = { ...t, id: t.id ?? uid("t") }; local.upsert("tables", saved); return saved; }
  const saved = t.id ? await http.patch<Table>(endpoints.tables.one(t.id), t) : await http.post<Table>(endpoints.tables.list, t);
  local.upsert("tables", saved);
  return saved;
}

export async function deleteTable(id: string) {
  if (IS_MOCK) { await mockDelay(); local.remove("tables", id); return; }
  await http.delete(endpoints.tables.one(id));
  local.remove("tables", id);
}
