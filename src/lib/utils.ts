import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";
import type { OrderChannel, OrderStatus, PaymentMethod } from "./types";

const twMerge = extendTailwindMerge({
  extend: { classGroups: { shadow: [{ shadow: ["soft", "card", "pop", "brand"] }] } },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function uid(prefix = "id") {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}${Date.now().toString(36).slice(-3)}`;
}

/* ---------- Formats ---------- */

const nf = new Intl.NumberFormat("fr-FR");
const nf2 = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });
const clean = (s: string) => s.replace(/[\u202f\u00a0 ]/g, "\u00a0");

/** 12 500 F */
export function fcfa(n: number) {
  return `${clean(nf.format(Math.round(n)))}\u00a0F`;
}
/** 12,5 k F — pour les axes et les petits espaces */
export function fcfaShort(n: number) {
  if (Math.abs(n) >= 1_000_000) return `${clean(nf2.format(n / 1_000_000))} M`;
  if (Math.abs(n) >= 1_000) return `${clean(nf2.format(Math.round(n / 100) / 10))} k`;
  return clean(nf.format(n));
}
export function num(n: number) {
  return clean(nf2.format(n));
}
export function pct(n: number, digits = 0) {
  const r = Number(n.toFixed(digits));
  const v = Object.is(r, -0) ? 0 : r;
  return `${v > 0 ? "+" : ""}${v.toFixed(digits).replace(".", ",")}\u00a0%`;
}
export function variation(current: number, previous: number) {
  if (!previous) return current ? 100 : 0;
  return ((current - previous) / previous) * 100;
}

export function timeAgo(iso: string) {
  const diff = Math.max(0, Date.now() - new Date(iso).getTime());
  const m = Math.floor(diff / 60_000);
  if (m < 1) return "à l'instant";
  if (m < 60) return `il y a ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `il y a ${h} h`;
  const d = Math.floor(h / 24);
  if (d < 7) return `il y a ${d} j`;
  return shortDate(iso);
}

export function minutesSince(iso: string) {
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60_000));
}

export function clock(iso: string) {
  return new Date(iso).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}
export function shortDate(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}
export function longDate(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
}
export function dayKey(d: Date | string) {
  const x = typeof d === "string" ? new Date(d) : d;
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
}

export function isToday(iso: string) {
  return new Date(iso).toDateString() === new Date().toDateString();
}

export function initials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]!.toUpperCase()).join("");
}

export function slugify(s: string) {
  return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function plural(n: number, one: string, many = `${one}s`) {
  return `${num(n)} ${Math.abs(n) > 1 ? many : one}`;
}

/* ---------- Libellés métier ---------- */

export const channelLabel: Record<OrderChannel, string> = {
  table: "Sur place",
  comptoir: "Comptoir",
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

export function orderOrigin(o: { tableName?: string; channel: OrderChannel }) {
  return o.tableName ?? channelLabel[o.channel];
}
