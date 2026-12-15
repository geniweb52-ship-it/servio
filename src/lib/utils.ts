import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

const twMerge = extendTailwindMerge({
  extend: { classGroups: { shadow: [{ shadow: ["soft", "pop"] }] } },
});
import type { OrderChannel, OrderStatus, PaymentMethod } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function uid(prefix = "id") {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-3)}`;
}

const nf = new Intl.NumberFormat("fr-FR");
export function fcfa(n: number) {
  return `${nf.format(Math.round(n)).replace(/ | /g, " ")} F`;
}
export function num(n: number) {
  return nf.format(n).replace(/ | /g, " ");
}

export function timeAgo(iso: string) {
  const diff = Math.max(0, Date.now() - new Date(iso).getTime());
  const m = Math.floor(diff / 60_000);
  if (m < 1) return "à l'instant";
  if (m < 60) return `il y a ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `il y a ${h} h`;
  return new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

export function clock(iso: string) {
  return new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

export function isToday(iso: string) {
  const d = new Date(iso);
  const n = new Date();
  return d.toDateString() === n.toDateString();
}

export const channelLabel: Record<OrderChannel, string> = {
  table: "Sur place",
  emporter: "À emporter",
  livraison: "Livraison",
};

export const statusLabel: Record<OrderStatus, string> = {
  nouvelle: "Nouvelle",
  preparation: "En préparation",
  prete: "Prête",
  terminee: "Terminée",
  annulee: "Annulée",
};

export const paymentLabel: Record<PaymentMethod, string> = {
  especes: "Espèces",
  wave: "Wave",
  orange_money: "Orange Money",
  carte: "Carte",
};

export const statusTone: Record<OrderStatus, "brand" | "info" | "ok" | "neutral" | "bad"> = {
  nouvelle: "brand", preparation: "info", prete: "ok", terminee: "neutral", annulee: "bad",
};
