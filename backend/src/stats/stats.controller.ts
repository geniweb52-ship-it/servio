import { BadRequestException, Controller, Get, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { z } from 'zod';
import type { AuthUser } from '../auth/auth.types.js';
import { RestaurantPolicy } from '../auth/policies.js';
import type { OrderChannel, PaymentMethod } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date attendue au format AAAA-MM-JJ.');
const salesQuery = z.object({ from: day, to: day });

const DAY = 86_400_000;
/** Dakar est à UTC+0 toute l'année : les jours sont comptés en UTC. */
const startOf = (key: string) => new Date(`${key}T00:00:00.000Z`);
const keyOf = (d: Date) => d.toISOString().slice(0, 10);
const CHANNELS: OrderChannel[] = ['table', 'comptoir', 'emporter', 'livraison'];
const METHODS: PaymentMethod[] = ['especes', 'wave', 'orange_money', 'carte'];

/**
 * Rapport des ventes (tableau de bord et page Rapports), calculé sur les vraies commandes.
 * Les commandes annulées ne comptent pas. Forme : SalesReport dans src/lib/types.ts du frontend.
 */
@Controller('stats')
export class StatsController {
  constructor(private readonly prisma: PrismaService) {}

  @Can(RestaurantPolicy, 'viewReports')
  @Get('sales')
  async sales(@CurrentUser() user: AuthUser, @Query({ schema: salesQuery }) q: z.infer<typeof salesQuery>) {
    const from = startOf(q.from);
    const end = new Date(startOf(q.to).getTime() + DAY);
    const span = end.getTime() - from.getTime();
    if (span <= 0 || span > 400 * DAY) throw new BadRequestException('Période invalide (400 jours maximum).');
    const restaurantId = user.restaurantId!;
    const notCancelled = { restaurantId, status: { not: 'annulee' as const } };

    const [orders, previous] = await Promise.all([
      this.prisma.order.findMany({
        where: { ...notCancelled, createdAt: { gte: from, lt: end } },
        select: { total: true, channel: true, paid: true, paymentMethod: true, createdAt: true, items: { select: { dishId: true, name: true, unitPrice: true, quantity: true } } },
      }),
      this.prisma.order.aggregate({
        where: { ...notCancelled, createdAt: { gte: new Date(from.getTime() - span), lt: from } },
        _sum: { total: true }, _count: true,
      }),
    ]);

    const days = new Map<string, { date: string; revenue: number; orders: number; byChannel: Record<OrderChannel, number> }>();
    for (let t = from.getTime(); t < end.getTime(); t += DAY) {
      const date = keyOf(new Date(t));
      days.set(date, { date, revenue: 0, orders: 0, byChannel: Object.fromEntries(CHANNELS.map((c) => [c, 0])) as Record<OrderChannel, number> });
    }
    const byPayment = Object.fromEntries(METHODS.map((m) => [m, 0])) as Record<PaymentMethod, number>;
    const byHour = Array.from({ length: 13 }, (_, i) => ({ hour: 11 + i, revenue: 0, orders: 0 }));
    const dishes = new Map<string, { dishId: string; name: string; quantity: number; revenue: number }>();

    for (const o of orders) {
      const d = days.get(keyOf(o.createdAt));
      if (d) { d.revenue += o.total; d.orders += 1; d.byChannel[o.channel] += 1; }
      if (o.paid && o.paymentMethod) byPayment[o.paymentMethod] += o.total;
      const h = byHour.find((x) => x.hour === o.createdAt.getUTCHours());
      if (h) { h.revenue += o.total; h.orders += 1; }
      for (const i of o.items) {
        const cur = dishes.get(i.dishId) ?? { dishId: i.dishId, name: i.name, quantity: 0, revenue: 0 };
        cur.quantity += i.quantity;
        cur.revenue += i.quantity * i.unitPrice;
        dishes.set(i.dishId, cur);
      }
    }

    const revenue = orders.reduce((s, o) => s + o.total, 0);
    return {
      from: q.from,
      to: q.to,
      revenue,
      orders: orders.length,
      averageTicket: orders.length ? revenue / orders.length : 0,
      previousRevenue: previous._sum.total ?? 0,
      previousOrders: previous._count,
      days: [...days.values()],
      topDishes: [...dishes.values()].sort((a, b) => b.quantity - a.quantity),
      byPayment,
      byHour,
    };
  }
}
