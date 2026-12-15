import { IS_MOCK } from "@/lib/config";
import { http } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { round3 } from "@/lib/domain/stock";
import { local, useServio } from "@/lib/store/restaurant";
import { useSession } from "@/lib/auth/session";
import type { MovementType, StockItem, StockMovement } from "@/lib/types";
import { uid } from "@/lib/utils";
import { mockDelay, nowIso } from "./_shared";

export async function saveStockItem(item: Omit<StockItem, "id"> & { id?: string }) {
  if (IS_MOCK) {
    await mockDelay();
    const isNew = !item.id;
    const saved: StockItem = { ...item, id: item.id ?? uid("s") };
    if (isNew) {
      local.upsert("stock", { ...saved, quantity: 0 });
      if (saved.quantity > 0) local.addMovement(movement(saved.id, "entree", saved.quantity, "Stock initial"));
    } else {
      local.upsert("stock", saved);
    }
    return saved;
  }
  const saved = item.id
    ? await http.patch<StockItem>(endpoints.stock.item(item.id), item)
    : await http.post<StockItem>(endpoints.stock.items, item);
  local.upsert("stock", saved);
  return saved;
}

export async function deleteStockItem(id: string) {
  if (IS_MOCK) { await mockDelay(); local.remove("stock", id); return; }
  await http.delete(endpoints.stock.item(id));
  local.remove("stock", id);
}

/**
 * Mouvement de stock.
 * - entrée / sortie : quantité positive saisie, le signe est déduit du type
 * - ajustement      : `quantity` = écart (positif ou négatif) entre stock compté et stock théorique
 */
export async function moveStock(stockItemId: string, type: Exclude<MovementType, "vente">, quantity: number, reason?: string) {
  const delta = type === "sortie" ? -Math.abs(quantity) : type === "entree" ? Math.abs(quantity) : quantity;
  if (IS_MOCK) {
    await mockDelay();
    local.addMovement(movement(stockItemId, type, round3(delta), reason));
    return;
  }
  const m = await http.post<StockMovement>(endpoints.stock.movements(stockItemId), { type: type.toUpperCase(), quantity: delta, reason });
  local.addMovement(m);
}

/** Inventaire : fixe la quantité réelle comptée (crée un ajustement de l'écart). */
export async function countStock(stockItemId: string, counted: number, reason = "Inventaire") {
  const item = useServio.getState().stock.find((s) => s.id === stockItemId);
  if (!item) return;
  const diff = round3(counted - item.quantity);
  if (diff === 0) return;
  await moveStock(stockItemId, "ajustement", diff, reason);
}

function movement(stockItemId: string, type: MovementType, quantity: number, reason?: string): StockMovement {
  return { id: uid("m"), stockItemId, type, quantity, reason, userName: useSession.getState().user?.name, createdAt: nowIso() };
}
