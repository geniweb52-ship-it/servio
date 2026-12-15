/**
 * DONNÉES DE DÉMONSTRATION — historique des ventes des jours passés.
 * Généré de façon déterministe (mêmes chiffres à chaque visite) pour alimenter
 * les rapports. En mode API, ces chiffres viennent de GET /stats/sales.
 */
import type { DailySales, DishSales, Order, PaymentMethod, SalesReport } from "@/lib/types";
import { byHour, byPayment, countable, emptyChannels, mergeDays, topDishes } from "@/lib/domain/stats";
import { dayKey } from "@/lib/utils";
import { dishWeights, rng, seedDishes } from "./seed";

const WEEKDAY_FACTOR = [1.35, 0.82, 0.86, 0.9, 0.97, 1.25, 1.45]; // dim → sam
const AVG_TICKET = 4300;

export function historyDays(days: number): DailySales[] {
  const out: DailySales[] = [];
  const today = new Date();
  for (let i = days; i >= 1; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = dayKey(d);
    const r = rng(Number(key.replace(/-/g, "")));
    const trend = 1 + (days - i) * 0.0035; // légère croissance
    const revenue = Math.round((205_000 * WEEKDAY_FACTOR[d.getDay()] * trend * (0.85 + r() * 0.3)) / 100) * 100;
    const orders = Math.max(1, Math.round(revenue / (AVG_TICKET * (0.9 + r() * 0.2))));
    const table = Math.round(orders * (0.42 + r() * 0.08));
    const livraison = Math.round(orders * (0.16 + r() * 0.06));
    const comptoir = Math.round(orders * 0.1);
    const byChannel = { ...emptyChannels(), table, livraison, comptoir, emporter: Math.max(0, orders - table - livraison - comptoir) };
    out.push({ date: key, revenue, orders, byChannel });
  }
  return out;
}

const HOUR_PROFILE: Record<number, number> = { 11: 4, 12: 11, 13: 14, 14: 9, 15: 4, 16: 3, 17: 4, 18: 6, 19: 10, 20: 14, 21: 12, 22: 6, 23: 3 };
const PAYMENT_SPLIT: Record<PaymentMethod, number> = { especes: 0.46, wave: 0.31, orange_money: 0.17, carte: 0.06 };

/** Rapport de ventes sur une période (jours passés générés + commandes réelles du jour). */
export function buildReport(fromDays: number, liveOrders: Order[]): SalesReport {
  const today = dayKey(new Date());
  const liveToday = countable(liveOrders).filter((o) => dayKey(o.createdAt) === today);
  const days = mergeDays(historyDays(fromDays - 1), liveToday);
  const previous = historyDays(fromDays * 2).slice(0, fromDays);

  const revenue = days.reduce((s, d) => s + d.revenue, 0);
  const orders = days.reduce((s, d) => s + d.orders, 0);
  const histRevenue = revenue - liveToday.reduce((s, o) => s + o.total, 0);
  const histOrders = orders - liveToday.length;

  // Plats : répartition de l'historique selon la popularité + ventes réelles du jour
  const totalW = Object.values(dishWeights).reduce((s, w) => s + w, 0);
  const itemsPerOrder = 2.1;
  const dishMap = new Map<string, DishSales>();
  seedDishes.forEach((d) => {
    const qty = Math.round((histOrders * itemsPerOrder * (dishWeights[d.id] ?? 1)) / totalW);
    dishMap.set(d.id, { dishId: d.id, name: d.name, quantity: qty, revenue: qty * d.price });
  });
  topDishes(liveToday, 50).forEach((t) => {
    const cur = dishMap.get(t.dishId) ?? { ...t, quantity: 0, revenue: 0 };
    dishMap.set(t.dishId, { ...cur, quantity: cur.quantity + t.quantity, revenue: cur.revenue + t.revenue });
  });

  const livePay = byPayment(liveToday);
  const pay = Object.fromEntries(
    (Object.keys(PAYMENT_SPLIT) as PaymentMethod[]).map((m) => [m, Math.round(histRevenue * PAYMENT_SPLIT[m]) + livePay[m]]),
  ) as Record<PaymentMethod, number>;

  const profileTotal = Object.values(HOUR_PROFILE).reduce((s, v) => s + v, 0);
  const liveHours = byHour(liveToday, 11, 23);
  const hours = liveHours.map((h) => ({
    hour: h.hour,
    revenue: Math.round((histRevenue * (HOUR_PROFILE[h.hour] ?? 0)) / profileTotal) + h.revenue,
    orders: Math.round((histOrders * (HOUR_PROFILE[h.hour] ?? 0)) / profileTotal) + h.orders,
  }));

  return {
    from: days[0]?.date ?? today,
    to: today,
    revenue,
    orders,
    averageTicket: orders ? revenue / orders : 0,
    previousRevenue: previous.reduce((s, d) => s + d.revenue, 0),
    previousOrders: previous.reduce((s, d) => s + d.orders, 0),
    days,
    topDishes: [...dishMap.values()].sort((a, b) => b.quantity - a.quantity),
    byPayment: pay,
    byHour: hours,
  };
}
