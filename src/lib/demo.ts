"use client";

import { useEffect } from "react";
import { DEMO_FLAG, IS_DEMO } from "@/lib/config";
import { roleHome } from "@/lib/auth/roles";
import { useSession } from "@/lib/auth/session";
import { dishCapacity } from "@/lib/domain/stock";
import { demoAccounts } from "@/lib/services/auth";
import { placePublicOrder, setOrderStatus } from "@/lib/services/orders";
import { demoState, useServio } from "@/lib/store/restaurant";
import type { OrderChannel, Role } from "@/lib/types";

/**
 * Démo de l'application de gestion, ouverte par le QR code de l'accueil (/demo).
 * Restaurant fictif « Chez Fatou », données dans l'onglet uniquement, aucun appel à l'API.
 */

export type DemoRole = Exclude<Role, "super_admin">;
export const DEMO_ROLES: DemoRole[] = ["gerant", "caissier", "cuisine"];

/** Active la démo pour cet onglet. La page doit ensuite être rechargée pour que l'application passe en données fictives. */
export function armDemo() {
  window.sessionStorage.setItem(DEMO_FLAG, "1");
}

/** Ouvre (ou rouvre) la démo : données fraîches, session du rôle choisi. Page déjà rechargée en mode démo. */
export function startDemo(role: DemoRole = "gerant") {
  useServio.setState(demoState());
  signInAs(role);
  return roleHome[role];
}

function signInAs(role: DemoRole) {
  const acc = demoAccounts.find((a) => a.role === role)!;
  useSession.getState().setSession(
    { id: `u_${role}`, name: acc.name, email: acc.email, role, restaurantId: "rest_1", restaurantName: "Chez Fatou" },
    null,
  );
}

/** Voir l'application avec les yeux d'un autre membre de l'équipe (mêmes données). */
export function switchDemoRole(role: DemoRole) {
  signInAs(role);
  return roleHome[role];
}

/** Quitte la démo : efface les données fictives de l'onglet puis charge la page demandée en mode normal. */
export function exitDemo(to = "/") {
  try {
    window.sessionStorage.removeItem(DEMO_FLAG);
    window.sessionStorage.removeItem("servio-tryout-data");
    window.sessionStorage.removeItem("servio-tryout-session");
  } catch { /* stockage indisponible : rien à effacer */ }
  window.location.href = to;
}

/* ------------------------------------------------------------------ */
/* Service fictif : des commandes arrivent pendant la visite           */
/* ------------------------------------------------------------------ */

const FIRST_ORDER_MS = 8_000;
const EVERY_MS = 45_000;
const NAMES = ["Awa", "Moussa", "Khady", "Ibrahima", "Ndeye", "Ousmane", "Mariama", "Pape"];
const ADDRESSES = ["Sacré-Cœur 3, villa 112", "Mermoz, près de la pharmacie", "Liberté 6, immeuble B", "Point E, rue 4"];
const CHANNELS: OrderChannel[] = ["table", "table", "table", "emporter", "livraison"];

const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];

/** Une commande client fictive (QR sur table, retrait ou livraison), comme en plein service. */
async function simulateOrder() {
  const s = useServio.getState();
  const dishes = s.dishes.filter((d) => d.active && dishCapacity(d, s.stock) >= 2);
  if (!dishes.length || !s.restaurant.slug) return;
  const count = 1 + Math.floor(Math.random() * 3);
  const items = [...new Set(Array.from({ length: count }, () => pick(dishes)))].map((d) => ({
    dishId: d.id, name: d.name, unitPrice: d.price, quantity: Math.random() < 0.25 ? 2 : 1,
  }));
  const channel = pick(CHANNELS);
  const table = channel === "table" ? pick(s.tables) : undefined;
  await placePublicOrder(s.restaurant.slug, {
    channel: table ? "table" : channel === "table" ? "emporter" : channel,
    tableId: table?.id,
    customerName: table ? undefined : pick(NAMES),
    customerPhone: table ? undefined : `77 ${100 + Math.floor(Math.random() * 900)} ${10 + Math.floor(Math.random() * 90)} ${10 + Math.floor(Math.random() * 90)}`,
    deliveryAddress: channel === "livraison" ? pick(ADDRESSES) : undefined,
    paymentMethod: pick(["especes", "wave", "orange_money"] as const),
    items,
  });
}

/** La cuisine fictive avance : une commande en préparation depuis plus de 3 min devient prête. */
async function simulateKitchen() {
  if (useSession.getState().user?.role === "cuisine") return; // le visiteur joue la cuisine lui-même
  const late = useServio.getState().orders
    .filter((o) => o.status === "preparation" && Date.now() - new Date(o.acceptedAt ?? o.createdAt).getTime() > 3 * 60_000)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0];
  if (late) await setOrderStatus(late.id, "prete");
}

/** À monter une fois dans l'espace (RoleGuard) : ne fait rien hors de la démo. */
export function useDemoService() {
  useEffect(() => {
    if (!IS_DEMO) return;
    const tick = () => { if (document.visibilityState === "visible") { void simulateOrder(); void simulateKitchen(); } };
    const first = window.setTimeout(tick, FIRST_ORDER_MS);
    const timer = window.setInterval(tick, EVERY_MS);
    return () => { window.clearTimeout(first); window.clearInterval(timer); };
  }, []);
}
