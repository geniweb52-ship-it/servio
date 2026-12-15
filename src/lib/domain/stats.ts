import type { DailySales, DishSales, Order, OrderChannel, PaymentMethod, SalesReport } from "@/lib/types";
import { dayKey } from "@/lib/utils";

const CHANNELS: OrderChannel[] = ["table", "comptoir", "emporter", "livraison"];
const PAYMENTS: PaymentMethod[] = ["especes", "wave", "orange_money", "carte"];

export const emptyChannels = (): Record<OrderChannel, number> => ({ table: 0, comptoir: 0, emporter: 0, livraison: 0 });
export const emptyPayments = (): Record<PaymentMethod, number> => ({ especes: 0, wave: 0, orange_money: 0, carte: 0 });

/** Commandes qui comptent dans le chiffre d'affaires. */
export function countable(orders: Order[]) {
  return orders.filter((o) => o.status !== "annulee");
}

export function todayStats(orders: Order[]) {
  const today = countable(orders).filter((o) => dayKey(o.createdAt) === dayKey(new Date()));
  const revenue = today.reduce((s, o) => s + o.total, 0);
  return { orders: today, revenue, count: today.length, average: today.length ? revenue / today.length : 0 };
}

export function byHour(orders: Order[], from = 8, to = 23) {
  return Array.from({ length: to - from + 1 }, (_, i) => {
    const h = from + i;
    const list = orders.filter((o) => new Date(o.createdAt).getHours() === h);
    return { hour: h, label: `${h}h`, revenue: list.reduce((s, o) => s + o.total, 0), orders: list.length };
  });
}

export function byChannel(orders: Order[]) {
  const acc = emptyChannels();
  orders.forEach((o) => { acc[o.channel] += 1; });
  return acc;
}

export function byPayment(orders: Order[]) {
  const acc = emptyPayments();
  orders.filter((o) => o.paid && o.paymentMethod).forEach((o) => { acc[o.paymentMethod!] += o.total; });
  return acc;
}

export function topDishes(orders: Order[], limit = 5): DishSales[] {
  const map = new Map<string, DishSales>();
  orders.forEach((o) => o.items.forEach((i) => {
    const cur = map.get(i.dishId) ?? { dishId: i.dishId, name: i.name, quantity: 0, revenue: 0 };
    cur.quantity += i.quantity;
    cur.revenue += i.quantity * i.unitPrice;
    map.set(i.dishId, cur);
  }));
  return [...map.values()].sort((a, b) => b.quantity - a.quantity).slice(0, limit);
}

/** Fusionne l'historique (jours passés) avec les commandes réelles du jour. */
export function mergeDays(history: DailySales[], orders: Order[]): DailySales[] {
  const map = new Map(history.map((d) => [d.date, { ...d, byChannel: { ...d.byChannel } }]));
  countable(orders).forEach((o) => {
    const k = dayKey(o.createdAt);
    const d = map.get(k) ?? { date: k, revenue: 0, orders: 0, byChannel: emptyChannels() };
    d.revenue += o.total;
    d.orders += 1;
    d.byChannel[o.channel] += 1;
    map.set(k, d);
  });
  return [...map.values()].sort((a, b) => a.date.localeCompare(b.date));
}

export function sumChannels(days: DailySales[]) {
  const acc = emptyChannels();
  days.forEach((d) => CHANNELS.forEach((c) => { acc[c] += d.byChannel[c]; }));
  return acc;
}

export function reportTotals(r: Pick<SalesReport, "days">) {
  const revenue = r.days.reduce((s, d) => s + d.revenue, 0);
  const orders = r.days.reduce((s, d) => s + d.orders, 0);
  return { revenue, orders, average: orders ? revenue / orders : 0 };
}

export { CHANNELS, PAYMENTS };
