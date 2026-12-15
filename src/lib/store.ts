"use client";

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type {
  Dish, MenuCategory, Order, OrderChannel, OrderItem, OrderStatus, PaymentMethod,
  Restaurant, StockItem, StockMovement, Table,
} from "./types";
import {
  buildSeedMovements, buildSeedOrders, seedCategories, seedDishes, seedRestaurant, seedStock, seedTables,
} from "./seed";
import { uid } from "./utils";

/**
 * Store de démonstration (localStorage).
 * Chaque action correspond à un endpoint de la future API NestJS — voir src/lib/api-contract.md.
 */

export interface PlaceOrderInput {
  channel: OrderChannel;
  tableId?: string;
  customerName?: string;
  customerPhone?: string;
  deliveryAddress?: string;
  note?: string;
  paymentMethod?: PaymentMethod;
  items: OrderItem[];
}

interface ServioState {
  restaurant: Restaurant;
  stock: StockItem[];
  movements: StockMovement[];
  categories: MenuCategory[];
  dishes: Dish[];
  tables: Table[];
  orders: Order[];
  nextOrderNumber: number;

  // Restaurant
  updateRestaurant: (patch: Partial<Restaurant>) => void;

  // Stock
  upsertStockItem: (item: Omit<StockItem, "id"> & { id?: string }) => void;
  deleteStockItem: (id: string) => void;
  moveStock: (id: string, delta: number, type: StockMovement["type"], reason?: string) => void;

  // Menu
  upsertDish: (dish: Omit<Dish, "id"> & { id?: string }) => void;
  deleteDish: (id: string) => void;
  toggleDish: (id: string) => void;
  addCategory: (name: string) => void;

  // Tables
  upsertTable: (t: Omit<Table, "id"> & { id?: string }) => void;
  deleteTable: (id: string) => void;

  // Commandes
  placeOrder: (input: PlaceOrderInput) => Order;
  setOrderStatus: (id: string, status: OrderStatus) => void;
  markPaid: (id: string, method: PaymentMethod) => void;

  resetDemo: () => void;
}

const initial = () => ({
  restaurant: seedRestaurant,
  stock: seedStock,
  movements: buildSeedMovements(),
  categories: seedCategories,
  dishes: seedDishes,
  tables: seedTables,
  orders: buildSeedOrders(),
  nextOrderNumber: 1042,
});

export const useServio = create<ServioState>()(
  persist(
    (set, get) => ({
      ...initial(),

      updateRestaurant: (patch) => set((s) => ({ restaurant: { ...s.restaurant, ...patch } })),

      upsertStockItem: (item) =>
        set((s) => {
          if (item.id && s.stock.some((x) => x.id === item.id)) {
            return { stock: s.stock.map((x) => (x.id === item.id ? { ...x, ...item, id: x.id } : x)) };
          }
          const created: StockItem = { ...item, id: uid("s") };
          const movements = created.quantity > 0
            ? [{ id: uid("m"), stockItemId: created.id, type: "entree" as const, quantity: created.quantity, reason: "Stock initial", createdAt: new Date().toISOString() }, ...s.movements]
            : s.movements;
          return { stock: [...s.stock, created], movements };
        }),

      deleteStockItem: (id) =>
        set((s) => ({
          stock: s.stock.filter((x) => x.id !== id),
          dishes: s.dishes.map((d) => ({ ...d, recipe: d.recipe.filter((r) => r.stockItemId !== id) })),
        })),

      moveStock: (id, delta, type, reason) =>
        set((s) => ({
          stock: s.stock.map((x) => (x.id === id ? { ...x, quantity: Math.max(0, x.quantity + delta) } : x)),
          movements: [
            { id: uid("m"), stockItemId: id, type, quantity: delta, reason, createdAt: new Date().toISOString() },
            ...s.movements,
          ].slice(0, 500),
        })),

      upsertDish: (dish) =>
        set((s) => {
          if (dish.id && s.dishes.some((d) => d.id === dish.id)) {
            return { dishes: s.dishes.map((d) => (d.id === dish.id ? { ...d, ...dish, id: d.id } : d)) };
          }
          return { dishes: [...s.dishes, { ...dish, id: uid("d") }] };
        }),
      deleteDish: (id) => set((s) => ({ dishes: s.dishes.filter((d) => d.id !== id) })),
      toggleDish: (id) => set((s) => ({ dishes: s.dishes.map((d) => (d.id === id ? { ...d, active: !d.active } : d)) })),
      addCategory: (name) =>
        set((s) => ({ categories: [...s.categories, { id: uid("c"), name, position: s.categories.length }] })),

      upsertTable: (t) =>
        set((s) => {
          if (t.id && s.tables.some((x) => x.id === t.id)) {
            return { tables: s.tables.map((x) => (x.id === t.id ? { ...x, ...t, id: x.id } : x)) };
          }
          return { tables: [...s.tables, { ...t, id: uid("t") }] };
        }),
      deleteTable: (id) => set((s) => ({ tables: s.tables.filter((t) => t.id !== id) })),

      placeOrder: (input) => {
        const s = get();
        const now = new Date().toISOString();
        const subtotal = input.items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
        const deliveryFee = input.channel === "livraison" ? s.restaurant.deliveryFee : 0;
        const table = input.tableId ? s.tables.find((t) => t.id === input.tableId) : undefined;
        const order: Order = {
          id: uid("o"),
          number: s.nextOrderNumber,
          channel: input.channel,
          tableId: input.tableId,
          tableName: table?.name,
          customerName: input.customerName,
          customerPhone: input.customerPhone,
          deliveryAddress: input.deliveryAddress,
          note: input.note,
          paymentMethod: input.paymentMethod,
          items: input.items,
          subtotal,
          deliveryFee,
          total: subtotal + deliveryFee,
          status: "nouvelle",
          paid: false,
          createdAt: now,
          updatedAt: now,
        };

        // Déduction automatique des portions selon la composition de chaque plat
        const consumption = new Map<string, number>();
        for (const item of input.items) {
          const dish = s.dishes.find((d) => d.id === item.dishId);
          dish?.recipe.forEach((r) => {
            consumption.set(r.stockItemId, (consumption.get(r.stockItemId) ?? 0) + r.quantity * item.quantity);
          });
        }
        const newMovements: StockMovement[] = [...consumption.entries()].map(([stockItemId, qty]) => ({
          id: uid("m"), stockItemId, type: "vente", quantity: -qty, orderNumber: order.number, createdAt: now,
        }));

        set({
          orders: [order, ...s.orders],
          nextOrderNumber: s.nextOrderNumber + 1,
          stock: s.stock.map((x) => consumption.has(x.id) ? { ...x, quantity: Math.max(0, x.quantity - consumption.get(x.id)!) } : x),
          movements: [...newMovements, ...s.movements].slice(0, 500),
        });
        return order;
      },

      setOrderStatus: (id, status) =>
        set((s) => ({
          orders: s.orders.map((o) => (o.id === id ? { ...o, status, updatedAt: new Date().toISOString() } : o)),
        })),

      markPaid: (id, method) =>
        set((s) => ({
          orders: s.orders.map((o) => (o.id === id ? { ...o, paid: true, paymentMethod: method, updatedAt: new Date().toISOString() } : o)),
        })),

      resetDemo: () => set(initial()),
    }),
    { name: "servio-demo-v1", storage: createJSONStorage(() => localStorage) },
  ),
);

// Synchronisation entre onglets : une commande passée depuis le mini-site
// apparaît instantanément dans le back-office (remplacé par Socket.IO en prod).
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === "servio-demo-v1") useServio.persist.rehydrate();
  });
}

/** Nombre de plats réalisables avec le stock actuel. */
export function dishCapacity(dish: Dish, stock: StockItem[]): number {
  if (dish.recipe.length === 0) return Infinity;
  return Math.min(
    ...dish.recipe.map((r) => {
      const item = stock.find((s) => s.id === r.stockItemId);
      if (!item || r.quantity <= 0) return Infinity;
      return Math.floor(item.quantity / r.quantity);
    }),
  );
}

export function dishCost(dish: Dish, stock: StockItem[]): number {
  return dish.recipe.reduce((sum, r) => sum + (stock.find((s) => s.id === r.stockItemId)?.unitCost ?? 0) * r.quantity, 0);
}

export function stockLevel(item: StockItem): "rupture" | "bas" | "ok" {
  if (item.quantity <= 0) return "rupture";
  if (item.quantity <= item.alertThreshold) return "bas";
  return "ok";
}
