import { BadRequestException, Body, ConflictException, Controller, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { AuthenticationError, CurrentUser, TokenService } from '@nestjs/authentication';
import { z } from 'zod';
import { slugify } from '../auth/auth.service.js';
import { toSessionUser, type AuthUser } from '../auth/auth.types.js';
import { isUniqueViolation, notFound } from '../common/serialize.js';
import { AuditService } from '../platform/audit.service.js';
import { LoginSecurityService } from '../platform/login-security.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { withAccess } from '../subscription/subscription.access.js';
import { SubscriptionService } from '../subscription/subscription.service.js';
import { AdminOnly, METHOD_LABEL, PAGE_SIZE, RESTAURANT_STATES, pageSchema, restaurantState } from './admin.shared.js';

const planId = z.enum(['essentiel', 'pro', 'business'], { message: 'Offre inconnue.' });
const cycle = z.enum(['mensuel', 'annuel']);

const listSchema = z.object({
  q: z.string().trim().max(100).optional(),
  state: z.enum([...RESTAURANT_STATES, 'tous', 'a_valider', 'bloques']).default('tous'),
  page: pageSchema,
});
const activateSchema = z.object({
  planId,
  cycle,
  method: z.enum(['especes', 'wave', 'orange_money', 'carte'], { message: 'Moyen de paiement inconnu.' }),
});
const reasonSchema = z.object({ reason: z.string().trim().max(300).optional() }).optional();
const extendSchema = z.object({ days: z.number().int().min(1, '1 jour minimum.').max(90, '90 jours maximum.') });
const changePlanSchema = z.object({ planId, cycle });
const supportSchema = z.object({ code: z.string().trim().regex(/^\d{6}$/, 'Le code fait 6 chiffres.') });
const updateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().min(2).max(40),
  type: z.string().trim().min(2).max(40),
  city: z.string().trim().min(2).max(60),
  phone: z.string().trim().max(30),
  address: z.string().trim().max(200),
  tagline: z.string().trim().max(160),
}).partial();

/** Durée d'une session de support (lecture seule). */
const SUPPORT_MINUTES = 60;

/** Espace All-In-Tech — restaurants : suivi, paiements, suspensions, archives, mode support. */
@AdminOnly()
@Controller('admin/restaurants')
export class AdminRestaurantsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly subscriptions: SubscriptionService,
    private readonly audit: AuditService,
    private readonly tokens: TokenService,
    private readonly security: LoginSecurityService,
  ) {}

  /**
   * Liste filtrable. Les demandes de paiement en attente remontent en tête.
   * `state` : un état, « a_valider » (offre demandée), « bloques » (essai terminé, échu, suspendu) ou « tous » (hors archives).
   */
  @Get()
  async list(@Query({ schema: listSchema }) query: z.infer<typeof listSchema>) {
    const q = query.q?.toLowerCase();
    const rows = await this.prisma.restaurant.findMany({
      where: q
        ? {
            OR: [
              { name: { contains: q, mode: 'insensitive' } },
              { slug: { contains: q, mode: 'insensitive' } },
              { city: { contains: q, mode: 'insensitive' } },
              { phone: { contains: q } },
              { users: { some: { OR: [{ email: { contains: q, mode: 'insensitive' } }, { name: { contains: q, mode: 'insensitive' } }, { phone: { contains: q } }] } } },
            ],
          }
        : undefined,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true, name: true, slug: true, type: true, city: true, phone: true, isOpen: true, createdAt: true, archivedAt: true,
        subscription: { include: { plan: { select: { name: true } } } },
        users: { where: { role: 'gerant' }, orderBy: { createdAt: 'asc' }, take: 1, select: { name: true, email: true, phone: true } },
        _count: { select: { users: true, orders: true } },
        orders: { orderBy: { createdAt: 'desc' }, take: 1, select: { createdAt: true } },
      },
    });

    const all = rows.map(({ users, _count, subscription, orders, ...r }) => ({
      ...r,
      state: restaurantState(r, subscription),
      owner: users[0] ?? null,
      usersCount: _count.users,
      ordersCount: _count.orders,
      lastOrderAt: orders[0]?.createdAt ?? null,
      subscription: subscription ? withAccess(subscription) : null,
    }));

    const counts = { tous: 0, a_valider: 0, bloques: 0, essai: 0, essai_termine: 0, actif: 0, echu: 0, suspendu: 0, archive: 0 };
    for (const r of all) {
      counts[r.state]++;
      if (r.state !== 'archive') counts.tous++;
      if (r.state !== 'archive' && r.subscription?.requestedPlanId) counts.a_valider++;
      if (['essai_termine', 'echu', 'suspendu'].includes(r.state)) counts.bloques++;
    }

    const filtered = all.filter((r) => {
      switch (query.state) {
        case 'tous': return r.state !== 'archive';
        case 'a_valider': return r.state !== 'archive' && !!r.subscription?.requestedPlanId;
        case 'bloques': return ['essai_termine', 'echu', 'suspendu'].includes(r.state);
        default: return r.state === query.state;
      }
    });
    filtered.sort((a, b) => Number(!!b.subscription?.requestedPlanId) - Number(!!a.subscription?.requestedPlanId));
    const start = (query.page - 1) * PAGE_SIZE;
    return { items: filtered.slice(start, start + PAGE_SIZE), total: filtered.length, page: query.page, pageSize: PAGE_SIZE, counts };
  }

  /** Fiche complète : infos, abonnement, factures, équipe, activité, historique des actions. */
  @Get(':id')
  async detail(@Param('id') id: string) {
    const r = await this.prisma.restaurant.findUnique({
      where: { id },
      include: {
        subscription: { include: { plan: true } },
        invoices: { orderBy: { issuedAt: 'desc' }, include: { plan: { select: { name: true } } } },
        users: {
          orderBy: [{ role: 'asc' }, { createdAt: 'asc' }],
          select: { id: true, name: true, email: true, phone: true, role: true, active: true, lastSeenAt: true, createdAt: true, mustChangePassword: true },
        },
        _count: { select: { dishes: true, tables: true, stockItems: true, orders: true, categories: true } },
      },
    });
    if (!r) throw notFound('Restaurant');
    const since = new Date(Date.now() - 30 * 86_400_000);
    const [last30, lastOrder, audit, locked] = await Promise.all([
      this.prisma.order.aggregate({ where: { restaurantId: id, createdAt: { gte: since }, status: { not: 'annulee' } }, _count: { _all: true }, _sum: { total: true } }),
      this.prisma.order.findFirst({ where: { restaurantId: id }, orderBy: { createdAt: 'desc' }, select: { createdAt: true } }),
      this.prisma.auditLog.findMany({ where: { restaurantId: id }, orderBy: { at: 'desc' }, take: 30 }),
      this.security.lockedEmails(),
    ]);
    const lockedSet = new Set(locked.map((l) => l.email));
    const { subscription, invoices, users, _count, nextOrderNumber: _n, ...restaurant } = r;
    return {
      restaurant,
      state: restaurantState(r, subscription),
      subscription: subscription ? withAccess(subscription) : null,
      invoices,
      team: users.map((u) => ({ ...u, locked: lockedSet.has(u.email) })),
      counts: _count,
      activity: { orders30d: last30._count._all, revenue30d: last30._sum.total ?? 0, lastOrderAt: lastOrder?.createdAt ?? null },
      audit,
    };
  }

  @Patch(':id')
  async update(@CurrentUser() admin: AuthUser, @Param('id') id: string, @Body({ schema: updateSchema }) body: z.infer<typeof updateSchema>) {
    const data = { ...body, ...(body.slug !== undefined ? { slug: slugify(body.slug) } : {}) };
    try {
      const r = await this.prisma.restaurant.update({ where: { id }, data, select: { id: true, name: true, slug: true } });
      await this.audit.log(admin, { action: 'restaurant.update', summary: `Informations modifiées (${Object.keys(body).join(', ')})`, targetType: 'restaurant', targetId: id, restaurantId: id, details: body });
      return r;
    } catch (e) {
      if (isUniqueViolation(e)) throw new ConflictException('Ce lien de mini-site est déjà pris par un autre restaurant.');
      throw notFound('Restaurant');
    }
  }

  /** Paiement reçu hors application → offre activée, période prolongée, facture payée. */
  @Post(':id/activate')
  @HttpCode(200)
  async activate(@CurrentUser() admin: AuthUser, @Param('id') id: string, @Body({ schema: activateSchema }) body: z.infer<typeof activateSchema>) {
    const result = await this.subscriptions.activate(id, body);
    await this.audit.log(admin, {
      action: 'restaurant.activate',
      summary: `Paiement validé : ${result.invoice.amount.toLocaleString('fr-FR')} F (${METHOD_LABEL[body.method]}), ${body.planId} ${body.cycle} — facture ${result.invoice.number}`,
      targetType: 'restaurant', targetId: id, restaurantId: id, details: { ...body, invoice: result.invoice.number, amount: result.invoice.amount },
    });
    return result;
  }

  @Post(':id/suspend')
  @HttpCode(200)
  async suspend(@CurrentUser() admin: AuthUser, @Param('id') id: string, @Body({ schema: reasonSchema }) body: z.infer<typeof reasonSchema>) {
    const sub = await this.subscriptions.suspend(id);
    await this.audit.log(admin, { action: 'restaurant.suspend', summary: `Restaurant suspendu${body?.reason ? ` : ${body.reason}` : ''}`, targetType: 'restaurant', targetId: id, restaurantId: id });
    return sub;
  }

  @Post(':id/reactivate')
  @HttpCode(200)
  async reactivate(@CurrentUser() admin: AuthUser, @Param('id') id: string) {
    const sub = await this.subscriptions.reactivate(id);
    await this.audit.log(admin, { action: 'restaurant.reactivate', summary: 'Suspension levée', targetType: 'restaurant', targetId: id, restaurantId: id });
    return sub;
  }

  @Post(':id/extend')
  @HttpCode(200)
  async extend(@CurrentUser() admin: AuthUser, @Param('id') id: string, @Body({ schema: extendSchema }) body: z.infer<typeof extendSchema>) {
    const sub = await this.subscriptions.extend(id, body.days);
    await this.audit.log(admin, {
      action: 'restaurant.extend', summary: `${sub.status === 'essai' ? 'Essai' : 'Abonnement'} prolongé de ${body.days} jour(s), jusqu'au ${sub.renewsAt.toLocaleDateString('fr-FR')}`,
      targetType: 'restaurant', targetId: id, restaurantId: id, details: body,
    });
    return sub;
  }

  @Post(':id/change-plan')
  @HttpCode(200)
  async changePlan(@CurrentUser() admin: AuthUser, @Param('id') id: string, @Body({ schema: changePlanSchema }) body: z.infer<typeof changePlanSchema>) {
    const sub = await this.subscriptions.changePlan(id, body.planId, body.cycle);
    await this.audit.log(admin, { action: 'restaurant.change_plan', summary: `Offre corrigée : ${body.planId} ${body.cycle}`, targetType: 'restaurant', targetId: id, restaurantId: id, details: body });
    return sub;
  }

  /** Archive (pas de suppression) : données conservées, accès et mini-site bloqués, comptes déconnectés. */
  @Post(':id/archive')
  @HttpCode(200)
  async archive(@CurrentUser() admin: AuthUser, @Param('id') id: string, @Body({ schema: reasonSchema }) body: z.infer<typeof reasonSchema>) {
    await this.subscriptions.archive(id);
    await this.audit.log(admin, { action: 'restaurant.archive', summary: `Restaurant archivé${body?.reason ? ` : ${body.reason}` : ''}`, targetType: 'restaurant', targetId: id, restaurantId: id });
    return { ok: true };
  }

  @Post(':id/restore')
  @HttpCode(200)
  async restore(@CurrentUser() admin: AuthUser, @Param('id') id: string) {
    await this.subscriptions.restore(id);
    await this.audit.log(admin, { action: 'restaurant.restore', summary: 'Restaurant sorti des archives (suspendu)', targetType: 'restaurant', targetId: id, restaurantId: id });
    return { ok: true };
  }

  /**
   * Mode support : jeton d'une heure qui montre l'espace du restaurant comme le voit son gérant,
   * en LECTURE SEULE (AccountStateGuard refuse toute modification). Exige un code 2FA frais.
   */
  @Post(':id/support-session')
  @HttpCode(200)
  async support(@CurrentUser() admin: AuthUser, @Param('id') id: string, @Body({ schema: supportSchema }) body: z.infer<typeof supportSchema>) {
    const r = await this.prisma.restaurant.findUnique({ where: { id }, select: { name: true } });
    if (!r) throw notFound('Restaurant');
    const expiresAt = Math.floor(Date.now() / 1000) + SUPPORT_MINUTES * 60;
    let accessToken: string;
    try {
      ({ accessToken } = await this.tokens.issue(admin.id, { method: 'support', claims: { support: id, supportExp: expiresAt }, secondFactor: { code: body.code } }));
    } catch (e) {
      if (e instanceof AuthenticationError) throw new BadRequestException('Code incorrect ou déjà utilisé. Attendez le code suivant.');
      throw e;
    }
    await this.audit.log(admin, { action: 'restaurant.support', summary: `Consultation en mode support (lecture seule, ${SUPPORT_MINUTES} min)`, targetType: 'restaurant', targetId: id, restaurantId: id });
    const user: AuthUser = {
      ...admin, role: 'gerant', restaurantId: id, restaurantName: r.name, mustChangePassword: false,
      support: { adminId: admin.id, adminName: admin.name, expiresAt },
    };
    return { accessToken, user: toSessionUser(user) };
  }
}
