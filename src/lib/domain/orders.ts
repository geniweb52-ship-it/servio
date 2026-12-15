import type { Order, OrderStatus } from "@/lib/types";
import { minutesSince } from "@/lib/utils";

export const ACTIVE_STATUSES: OrderStatus[] = ["nouvelle", "preparation", "prete"];

export function isActive(o: Order) {
  return ACTIVE_STATUSES.includes(o.status);
}

export function itemsCount(o: Pick<Order, "items">) {
  return o.items.reduce((s, i) => s + i.quantity, 0);
}

/** Minutes écoulées depuis l'étape en cours (création pour « nouvelle », acceptation pour « préparation »). */
export function elapsedMinutes(o: Order) {
  return minutesSince(o.createdAt);
}

export function isLate(o: Order, lateAfter: number) {
  return (o.status === "nouvelle" || o.status === "preparation") && elapsedMinutes(o) >= lateAfter;
}

/** Libellé de l'action finale selon le canal. */
export function finishLabel(o: Pick<Order, "channel">) {
  return o.channel === "livraison" ? "Livrée" : o.channel === "emporter" ? "Récupérée" : "Servie";
}

export function summary(o: Pick<Order, "items">) {
  return o.items.map((i) => `${i.quantity}× ${i.name}`).join(", ");
}
