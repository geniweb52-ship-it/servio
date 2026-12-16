import { Body, ConflictException, Controller, Get, Header, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser, Public } from '@nestjs/authentication';
import { z } from 'zod';
import type { AuthUser } from '../auth/auth.types.js';
import { notFound } from '../common/serialize.js';
import type { Prisma } from '../generated/prisma/client.js';
import { AuditService } from '../platform/audit.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AdminOnly, METHOD_LABEL, PAGE_SIZE, pageSchema } from './admin.shared.js';

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date au format AAAA-MM-JJ.');
const invoiceQuery = z.object({
  from: day.optional(),
  to: day.optional(),
  status: z.enum(['payee', 'annulee', 'tous']).default('tous'),
  method: z.enum(['especes', 'wave', 'orange_money', 'carte', 'tous']).default('tous'),
  q: z.string().trim().max(100).optional(),
  page: pageSchema,
});
const cancelSchema = z.object({ reason: z.string().trim().min(3, 'Indiquez le motif.').max(300) });
const limit = z.number().int().min(1).max(10_000).nullable();
const planSchema = z.object({
  name: z.string().trim().min(2).max(40),
  monthlyPrice: z.number().int().min(0).max(10_000_000),
  yearlyPrice: z.number().int().min(0).max(100_000_000),
  description: z.string().trim().max(300),
  features: z.array(z.string().trim().min(1).max(120)).max(20),
  maxUsers: limit,
  maxTables: limit,
  maxDishes: limit,
  highlighted: z.boolean(),
  active: z.boolean(),
}).partial();

function invoiceWhere(q: z.infer<typeof invoiceQuery>): Prisma.InvoiceWhereInput {
  return {
    ...(q.status !== 'tous' ? { status: q.status } : {}),
    ...(q.method !== 'tous' ? { method: q.method } : {}),
    ...(q.from || q.to ? { issuedAt: { ...(q.from ? { gte: new Date(`${q.from}T00:00:00Z`) } : {}), ...(q.to ? { lt: new Date(new Date(`${q.to}T00:00:00Z`).getTime() + 86_400_000) } : {}) } } : {}),
    ...(q.q ? { OR: [{ number: { contains: q.q, mode: 'insensitive' } }, { restaurant: { name: { contains: q.q, mode: 'insensitive' } } }] } : {}),
  };
}

const csvCell = (v: string | number | null | undefined) => {
  const s = v == null ? '' : String(v);
  // Neutralise les formules (=, +, -, @) à l'ouverture dans Excel.
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[";\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

/** Espace All-In-Tech — factures et offres. */
@AdminOnly()
@Controller('admin')
export class AdminBillingController {
  constructor(private readonly prisma: PrismaService, private readonly audit: AuditService) {}

  @Get('invoices')
  async invoices(@Query({ schema: invoiceQuery }) query: z.infer<typeof invoiceQuery>) {
    const where = invoiceWhere(query);
    const [items, total, paid, byMethod] = await Promise.all([
      this.prisma.invoice.findMany({
        where, orderBy: { issuedAt: 'desc' }, skip: (query.page - 1) * PAGE_SIZE, take: PAGE_SIZE,
        include: { restaurant: { select: { id: true, name: true, slug: true } }, plan: { select: { name: true } } },
      }),
      this.prisma.invoice.count({ where }),
      this.prisma.invoice.aggregate({ where: { ...where, status: 'payee' }, _sum: { amount: true }, _count: { _all: true } }),
      this.prisma.invoice.groupBy({ by: ['method'], where: { ...where, status: 'payee' }, _sum: { amount: true }, _count: { _all: true } }),
    ]);
    return {
      items, total, page: query.page, pageSize: PAGE_SIZE,
      totals: {
        paidAmount: paid._sum.amount ?? 0,
        paidCount: paid._count._all,
        byMethod: byMethod.map((m) => ({ method: m.method, amount: m._sum.amount ?? 0, count: m._count._all })),
      },
    };
  }

  /** Export comptable (CSV, séparateur « ; » pour Excel en français). */
  @Get('invoices/export')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  @Header('Content-Disposition', 'attachment; filename="factures-servio.csv"')
  async exportCsv(@Query({ schema: invoiceQuery }) query: z.infer<typeof invoiceQuery>) {
    const rows = await this.prisma.invoice.findMany({
      where: invoiceWhere(query), orderBy: { issuedAt: 'asc' }, take: 20_000,
      include: { restaurant: { select: { name: true } }, plan: { select: { name: true } } },
    });
    const head = ['Numéro', 'Date', 'Restaurant', 'Offre', 'Montant (FCFA)', 'Moyen', 'Statut', 'Payée le', 'Motif annulation'];
    const lines = rows.map((i) => [
      i.number, i.issuedAt.toISOString().slice(0, 10), i.restaurant.name, i.plan.name, i.amount,
      i.method ? METHOD_LABEL[i.method] : '', i.status === 'annulee' ? 'Annulée' : 'Payée', i.paidAt?.toISOString().slice(0, 10) ?? '', i.cancelReason ?? '',
    ].map(csvCell).join(';'));
    return '﻿' + [head.join(';'), ...lines].join('\r\n');
  }

  /**
   * Annule une facture saisie par erreur (le montant sort des encaissements).
   * La période d'abonnement n'est pas modifiée : suspendre le restaurant si nécessaire.
   */
  @Post('invoices/:id/cancel')
  @HttpCode(200)
  async cancel(@CurrentUser() admin: AuthUser, @Param('id') id: string, @Body({ schema: cancelSchema }) body: z.infer<typeof cancelSchema>) {
    const inv = await this.prisma.invoice.findUnique({ where: { id } });
    if (!inv) throw notFound('Facture');
    if (inv.status === 'annulee') throw new ConflictException('Cette facture est déjà annulée.');
    const updated = await this.prisma.invoice.update({ where: { id }, data: { status: 'annulee', cancelledAt: new Date(), cancelReason: body.reason } });
    await this.audit.log(admin, {
      action: 'invoice.cancel', summary: `Facture ${inv.number} annulée (${inv.amount.toLocaleString('fr-FR')} F) : ${body.reason}`,
      targetType: 'invoice', targetId: id, restaurantId: inv.restaurantId,
    });
    return updated;
  }

  @Get('plans')
  async plans() {
    const plans = await this.prisma.plan.findMany({ orderBy: { monthlyPrice: 'asc' }, include: { _count: { select: { subscriptions: true } } } });
    return plans.map(({ _count, ...p }) => ({ ...p, subscribers: _count.subscriptions }));
  }

  /** Prix et limites d'une offre. Les restaurants déjà payés gardent leur période en cours. */
  @Patch('plans/:id')
  async updatePlan(@CurrentUser() admin: AuthUser, @Param('id') id: string, @Body({ schema: planSchema }) body: z.infer<typeof planSchema>) {
    const before = await this.prisma.plan.findUnique({ where: { id: id as never } });
    if (!before) throw notFound('Offre');
    const plan = await this.prisma.plan.update({ where: { id: before.id }, data: body });
    await this.audit.log(admin, {
      action: 'plan.update', summary: `Offre ${plan.name} modifiée (${Object.keys(body).join(', ')})`, targetType: 'plan', targetId: plan.id,
      details: { before: { monthlyPrice: before.monthlyPrice, yearlyPrice: before.yearlyPrice, maxUsers: before.maxUsers, maxTables: before.maxTables, maxDishes: before.maxDishes, active: before.active }, after: body },
    });
    return plan;
  }
}

/** Offres en vigueur (page Abonnement, inscription) : les prix suivent ce qu'All-In-Tech a fixé. */
@Controller('plans')
export class PlansController {
  constructor(private readonly prisma: PrismaService) {}

  @Public()
  @Get()
  plans() {
    return this.prisma.plan.findMany({ where: { active: true }, orderBy: { monthlyPrice: 'asc' } });
  }
}
