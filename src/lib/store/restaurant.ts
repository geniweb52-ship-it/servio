"use client";

/**
 * Cache client des données du restaurant courant (un seul tenant à la fois).
 *
 * - Mode démo : initialisé avec src/lib/mock/seed.ts et persisté dans localStorage
 *   (synchronisé entre onglets → simule le temps réel).
 * - Mode API  : rempli par les services (src/lib/services) et par les événements Socket.IO.
 *
 * Les composants LISENT ce store ; ils ne le modifient JAMAIS directement :
 * toute écriture passe par un service (qui appelle l'API ou le mock).
 */
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { IS_DEMO, IS_MOCK } from "@/lib/config";
import { consumptionOf, round3 } from "@/lib/domain/stock";
import type {
  Dish, MenuCategory, Order, Restaurant, StaffMember, StockItem, StockMovement, Subscription, Table,
} from "@/lib/types";
import {
  buildSeedMovements, buildSeedOrders, seedCategories, seedDishes, seedRestaurant, seedStock, seedSubscription, seedTables, seedTeam,
} from "@/lib/mock/seed";

export interface RestaurantState {
  restaurant: Restaurant;
  subscription: Subscription;
  team: StaffMember[];
  stock: StockItem[];
  movements: StockMovement[];
  categories: MenuCategory[];
  dishes: Dish[];
  tables: Table[];
  orders: Order[];
  nextOrderNumber: number;
}

const emptyState = (): RestaurantState => ({
  restaurant: { ...seedRestaurant, id: "", name: "", slug: "" },
  subscription: seedSubscription,
  team: [], stock: [], movements: [], categories: [], dishes: [], tables: [], orders: [],
  nextOrderNumber: 1,
});

export const demoState = (): RestaurantState => ({
  restaurant: seedRestaurant,
  subscription: seedSubscription,
  team: seedTeam,
  stock: seedStock,
  movements: buildSeedMovements(),
  categories: seedCategories,
  dishes: seedDishes,
  tables: seedTables,
  orders: buildSeedOrders(),
  nextOrderNumber: 1101,
});

// La démo de l'accueil (/demo) vit dans l'onglet seulement, à part de tout vrai compte.
export const STORE_KEY = IS_DEMO ? "servio-tryout-data" : "servio-demo-v2";

export const useServio = create<RestaurantState>()(
  persist(() => (IS_MOCK ? demoState() : emptyState()), {
    name: STORE_KEY,
    storage: createJSONStorage(() => (IS_MOCK && !IS_DEMO ? localStorage : sessionStorage)),
    skipHydration: !IS_MOCK,
  }),
);

/* ------------------------------------------------------------------ */
/* Mutations locales (appelées uniquement par les services)           */
/* ------------------------------------------------------------------ */

const set = useServio.setState;
const get = useServio.getState;
const now = () => new Date().toISOString();

export const local = {
  replace(patch: Partial<RestaurantState>) {
    set(patch);
  },
  updateRestaurant(patch: Partial<Restaurant>) {
    set((s) => ({ restaurant: { ...s.restaurant, ...patch } }));
  },

  upsert<K extends "stock" | "dishes" | "tables" | "team" | "categories">(key: K, item: RestaurantState[K][number]) {
    set((s) => {
      const list = s[key] as { id: string }[];
      const exists = list.some((x) => x.id === item.id);
      return { [key]: exists ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item] } as Partial<RestaurantState>;
    });
  },
  remove<K extends "stock" | "dishes" | "tables" | "team" | "categories">(key: K, id: string) {
    set((s) => ({ [key]: (s[key] as { id: string }[]).filter((x) => x.id !== id) }) as Partial<RestaurantState>);
    if (key === "stock") set((s) => ({ dishes: s.dishes.map((d) => ({ ...d, recipe: d.recipe.filter((r) => r.stockItemId !== id) })) }));
  },

  addMovement(m: StockMovement) {
    set((s) => ({
      stock: s.stock.map((x) => (x.id === m.stockItemId ? { ...x, quantity: Math.max(0, round3(x.quantity + m.quantity)) } : x)),
      movements: [m, ...s.movements].slice(0, 800),
    }));
  },

  upsertOrder(order: Order) {
    set((s) => {
      const exists = s.orders.some((o) => o.id === order.id);
      return {
        orders: exists ? s.orders.map((o) => (o.id === order.id ? order : o)) : [order, ...s.orders],
        nextOrderNumber: Math.max(s.nextOrderNumber, order.number + 1),
      };
    });
  },

  /** Démo uniquement : déduit les ingrédients selon les recettes (fait côté serveur en prod). */
  deductForOrder(order: Order, userName?: string) {
    const consumption = consumptionOf(order.items, get().dishes);
    const at = now();
    const moves: StockMovement[] = [...consumption.entries()].map(([stockItemId, qty]) => ({
      id: `m_${order.id}_${stockItemId}`, stockItemId, type: "vente", quantity: -qty, orderNumber: order.number, userName, createdAt: at,
    }));
    set((s) => ({
      stock: s.stock.map((x) => (consumption.has(x.id) ? { ...x, quantity: Math.max(0, round3(x.quantity - consumption.get(x.id)!)) } : x)),
      movements: [...moves, ...s.movements].slice(0, 800),
    }));
  },
};

// Synchronisation entre onglets en mode démo : une commande passée depuis le
// mini-site apparaît instantanément en caisse et en cuisine (Socket.IO en prod).
if (typeof window !== "undefined" && IS_MOCK) {
  window.addEventListener("storage", (e) => {
    if (e.key === STORE_KEY) useServio.persist.rehydrate();
  });
}
