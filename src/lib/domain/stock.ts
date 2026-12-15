import type { Dish, OrderItem, StockItem } from "@/lib/types";

/** Unités proposées (le gérant peut aussi en saisir une autre). */
export const STOCK_UNITS = ["portion", "pièce", "canette", "bouteille", "sachet", "kg", "litre"] as const;

/** Unités qui acceptent des quantités décimales. */
export function isDecimalUnit(unit: string) {
  return /^(kg|kilo|kilogramme|g|litre|l|cl|ml)$/i.test(unit.trim());
}

export function unitLabel(unit: string, qty: number) {
  // Les symboles (kg, L, cl…) sont invariables ; en français, le pluriel commence à 2 (1,5 litre, 2,4 litres).
  if (/^(kg|g|l|cl|ml)$/i.test(unit.trim()) || Math.abs(qty) < 2) return unit;
  if (/[sx]$/.test(unit)) return unit;
  return `${unit}s`;
}

export type StockLevel = "rupture" | "bas" | "ok";

export function stockLevel(item: StockItem): StockLevel {
  if (item.quantity <= 0) return "rupture";
  if (item.quantity <= item.alertThreshold) return "bas";
  return "ok";
}

export const stockLevelLabel: Record<StockLevel, string> = { rupture: "Rupture", bas: "Stock bas", ok: "OK" };

/** Remplissage visuel de la jauge (le seuil est placé au tiers). */
export function stockFill(item: StockItem) {
  return Math.min(100, (item.quantity / Math.max(item.alertThreshold * 3, 1)) * 100);
}

/** Nombre de plats réalisables avec le stock actuel. */
export function dishCapacity(dish: Dish, stock: StockItem[]): number {
  if (dish.recipe.length === 0) return Infinity;
  return Math.min(
    ...dish.recipe.map((r) => {
      const item = stock.find((s) => s.id === r.stockItemId);
      if (!item || r.quantity <= 0) return Infinity;
      return Math.floor(item.quantity / r.quantity + 1e-9);
    }),
  );
}

/** Coût de revient d'un plat selon sa recette. */
export function dishCost(dish: Pick<Dish, "recipe">, stock: StockItem[]): number {
  return dish.recipe.reduce((sum, r) => sum + (stock.find((s) => s.id === r.stockItemId)?.unitCost ?? 0) * r.quantity, 0);
}

export function dishMargin(dish: Dish, stock: StockItem[]) {
  const cost = dishCost(dish, stock);
  return { cost, margin: dish.price - cost, rate: dish.price ? ((dish.price - cost) / dish.price) * 100 : 0 };
}

/** Consommation de stock d'une liste d'articles vendus (déduction automatique). */
export function consumptionOf(items: Pick<OrderItem, "dishId" | "quantity">[], dishes: Dish[]) {
  const map = new Map<string, number>();
  for (const item of items) {
    const dish = dishes.find((d) => d.id === item.dishId);
    dish?.recipe.forEach((r) => map.set(r.stockItemId, round3((map.get(r.stockItemId) ?? 0) + r.quantity * item.quantity)));
  }
  return map;
}

export function round3(n: number) {
  return Math.round(n * 1000) / 1000;
}

export function stockValue(stock: StockItem[]) {
  return stock.reduce((s, i) => s + i.quantity * i.unitCost, 0);
}
