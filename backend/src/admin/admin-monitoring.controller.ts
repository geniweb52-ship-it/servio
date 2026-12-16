import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Body, Controller, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { z } from 'zod';
import type { AuthUser } from '../auth/auth.types.js';
import { notFound } from '../common/serialize.js';
import type { Prisma } from '../generated/prisma/client.js';
import { AuditService } from '../platform/audit.service.js';
import { LoginSecurityService } from '../platform/login-security.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AdminOnly, PAGE_SIZE, pageSchema, restaurantState, type RestaurantState } from './admin.shared.js';

const APP_VERSION = (() => {
  try { return (JSON.parse(readFileSync(join(import.meta.dirname, '..', '..', 'package.json'), 'utf8')) as { version: string }).version; } catch { return 'inconnue'; }
})();
const STARTED_AT = new Date();

const auditQuery = z.object({
  action: z.string().trim().max(60).optional(),
  restaurantId: z.string().trim().max(40).optional(),
  actorId: z.string().trim().max(40).optional(),
  q: z.string().trim().max(100).optional(),
  page: pageSchema,
});
const errorsQuery = z.object({
  state: z.enum(['ouvertes', 'resolues', 'toutes']).default('ouvertes'),
  source: z.enum(['api', 'web', 'toutes']).default('toutes'),
  page: pageSchema,
});
const attemptsQuery = z.object({ only: z.enum(['echecs', 'toutes']).default('toutes'), email: z.string().trim().max(120).optional() });
const unlockSchema = z.object({ email: z.string().trim().toLowerCase().max(200) });

const startOfUtcDay = (d = new Date()) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
const startOfMonth = (offset = 0) => { const d = new Date(); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + offset, 1)); };

/** Espace All-In-Tech — vue d'ensemble, système, journal d'audit, sécurité et erreurs. */
@AdminOnly()
@Controller('admin')
export class AdminMonitoringController {
  constructor(private readonly prisma: PrismaService, private readonly security: LoginSecurityService, private readonly audit: AuditService) {}

  @Get('overview')
  async overview() {
    const now = Date.now();
    const in24h = new Date(now + 86_400_000);
    const in7d = new Date(now + 7 * 86_400_000);
    const today = startOfUtcDay();
    const weeksAgo = new Date(startOfUtcDay().getTime() - 7 * 8 * 86_400_000);

    const [restaurants, thisMonth, lastMonth, ordersToday, users, activeUsers, openErrors, failed24h, recentAudit, locked] = await Promise.all([
      this.prisma.restaurant.findMany({
        select: { id: true, name: true, slug: true, createdAt: true, archivedAt: true, subscription: { include: { plan: { select: { name: true, monthlyPrice: true, yearlyPrice: true } } } } },
      }),
      this.prisma.invoice.aggregate({ where: { status: 'payee', paidAt: { gte: startOfMonth() } }, _sum: { amount: true }, _count: { _all: true } }),
      this.prisma.invoice.aggregate({ where: { status: 'payee', paidAt: { gte: startOfMonth(-1), lt: startOfMonth() } }, _sum: { amount: true } }),
      this.prisma.order.aggregate({ where: { createdAt: { gte: today }, status: { not: 'annulee' } }, _count: { _all: true }, _sum: { total: true } }),
      this.prisma.user.count({ where: { role: { not: 'super_admin' } } }),
      this.prisma.user.count({ where: { role: { not: 'super_admin' }, lastSeenAt: { gte: new Date(now - 86_400_000) } } }),
      this.prisma.errorLog.count({ where: { resolvedAt: null } }),
      this.prisma.loginAttempt.count({ where: { success: false, at: { gte: new Date(now - 86_400_000) } } }),
      this.prisma.auditLog.findMany({ orderBy: { at: 'desc' }, take: 8 }),
      this.security.lockedEmails(),
    ]);

    const states: Record<RestaurantState, number> = { essai: 0, essai_termine: 0, actif: 0, echu: 0, suspendu: 0, archive: 0 };
    let mrr = 0;
    const trialsEnding: { id: string; name: string; renewsAt: Date }[] = [];
    const renewals: { id: string; name: string; renewsAt: Date; plan: string | null }[] = [];
    const requests: { id: string; name: string; planId: string; cycle: string | null; requestedAt: Date | null }[] = [];
    const signups = Array.from({ length: 8 }, (_, i) => ({ weekStart: new Date(weeksAgo.getTime() + i * 7 * 86_400_000), count: 0 }));

    for (const r of restaurants) {
      const s = r.subscription;
      const state = restaurantState(r, s);
      states[state]++;
      if (state === 'actif' && s?.plan) mrr += s.cycle === 'annuel' ? Math.round(s.plan.yearlyPrice / 12) : s.plan.monthlyPrice;
      if (state === 'essai' && s && s.renewsAt < in24h) trialsEnding.push({ id: r.id, name: r.name, renewsAt: s.renewsAt });
      if (state === 'actif' && s && s.renewsAt < in7d) renewals.push({ id: r.id, name: r.name, renewsAt: s.renewsAt, plan: s.plan?.name ?? null });
      if (state !== 'archive' && s?.requestedPlanId) requests.push({ id: r.id, name: r.name, planId: s.requestedPlanId, cycle: s.requestedCycle, requestedAt: s.requestedAt });
      const w = Math.floor((r.createdAt.getTime() - weeksAgo.getTime()) / (7 * 86_400_000));
      if (w >= 0 && w < 8) signups[w].count++;
    }
    const byDate = <T extends { renewsAt: Date }>(a: T, b: T) => a.renewsAt.getTime() - b.renewsAt.getTime();

    return {
      restaurants: { total: restaurants.length - states.archive, states },
      revenue: { thisMonth: thisMonth._sum.amount ?? 0, invoicesThisMonth: thisMonth._count._all, lastMonth: lastMonth._sum.amount ?? 0, mrr },
      orders: { today: ordersToday._count._all, volumeToday: ordersToday._sum.total ?? 0 },
      users: { total: users, active24h: activeUsers },
      todo: {
        requests: requests.sort((a, b) => (a.requestedAt?.getTime() ?? 0) - (b.requestedAt?.getTime() ?? 0)),
        trialsEnding: trialsEnding.sort(byDate),
        renewals: renewals.sort(byDate),
      },
      health: { openErrors, failedLogins24h: failed24h, lockedAccounts: locked.length },
      signups,
      recentAudit,
    };
  }

  @Get('system')
  async system() {
    const t0 = performance.now();
    const [[{ version }], [{ size }], migrations] = await Promise.all([
      this.prisma.$queryRaw<{ version: string }[]>`SELECT version()`,
      this.prisma.$queryRaw<{ size: bigint }[]>`SELECT pg_database_size(current_database()) AS size`,
      this.prisma.$queryRaw<{ migration_name: string; finished_at: Date | null }[]>`
        SELECT migration_name, finished_at FROM "_prisma_migrations" ORDER BY started_at DESC LIMIT 5`,
    ]);
    const latencyMs = Math.round(performance.now() - t0);
    const [restaurants, users, orders, dishes, stockItems, movements, invoices, audit, errors, attempts] = await Promise.all([
      this.prisma.restaurant.count(), this.prisma.user.count(), this.prisma.order.count(), this.prisma.dish.count(),
      this.prisma.stockItem.count(), this.prisma.stockMovement.count(), this.prisma.invoice.count(), this.prisma.auditLog.count(),
      this.prisma.errorLog.count(), this.prisma.loginAttempt.count(),
    ]);
    const mem = process.memoryUsage();
    const admins = await this.prisma.user.findMany({ where: { role: 'super_admin', active: true }, select: { id: true } });
    const withMfa = await this.prisma.mfaTotp.count({ where: { userId: { in: admins.map((a) => a.id) }, confirmed: true } });
    return {
      api: {
        version: APP_VERSION, environment: process.env.NODE_ENV ?? 'development', node: process.version,
        startedAt: STARTED_AT, uptimeSeconds: Math.round(process.uptime()),
        memoryMb: { rss: Math.round(mem.rss / 1048576), heapUsed: Math.round(mem.heapUsed / 1048576) },
      },
      database: {
        status: 'up', latencyMs, version: version.split(' ').slice(0, 2).join(' '), sizeMb: Math.round(Number(size) / 1048576 * 10) / 10,
        migrations: migrations.map((m) => ({ name: m.migration_name, appliedAt: m.finished_at })),
      },
      counts: { restaurants, users, orders, dishes, stockItems, movements, invoices, audit, errors, loginAttempts: attempts },
      security: { adminsActive: admins.length, adminsWithMfa: withMfa, mfaRequired: true, loginLockAfter: 5, rateLimitPerMinute: 120 },
    };
  }

  @Get('audit')
  async auditLog(@Query({ schema: auditQuery }) query: z.infer<typeof auditQuery>) {
    const where: Prisma.AuditLogWhereInput = {
      ...(query.action ? { action: { startsWith: query.action } } : {}),
      ...(query.restaurantId ? { restaurantId: query.restaurantId } : {}),
      ...(query.actorId ? { actorId: query.actorId } : {}),
      ...(query.q ? { OR: [{ summary: { contains: query.q, mode: 'insensitive' } }, { actorName: { contains: query.q, mode: 'insensitive' } }] } : {}),
    };
    const [items, total, actions] = await Promise.all([
      this.prisma.auditLog.findMany({ where, orderBy: { at: 'desc' }, skip: (query.page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
      this.prisma.auditLog.count({ where }),
      this.prisma.auditLog.findMany({ distinct: ['action'], select: { action: true }, orderBy: { action: 'asc' } }),
    ]);
    const ids = [...new Set(items.map((i) => i.restaurantId).filter((v): v is string => !!v))];
    const names = new Map((await this.prisma.restaurant.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } })).map((r) => [r.id, r.name]));
    return {
      items: items.map((i) => ({ ...i, restaurantName: i.restaurantId ? names.get(i.restaurantId) ?? null : null })),
      total, page: query.page, pageSize: PAGE_SIZE, actions: actions.map((a) => a.action),
    };
  }

  /** Connexions : verrouillages en cours, tentatives récentes, super-admins et leur double authentification. */
  @Get('security')
  async securityOverview(@Query({ schema: attemptsQuery }) query: z.infer<typeof attemptsQuery>) {
    const since = new Date(Date.now() - 86_400_000);
    const [locked, attempts, failures, successes, ips, admins] = await Promise.all([
      this.security.lockedEmails(),
      this.prisma.loginAttempt.findMany({
        where: { ...(query.only === 'echecs' ? { success: false } : {}), ...(query.email ? { email: { contains: query.email.toLowerCase() } } : {}) },
        orderBy: { at: 'desc' }, take: 150,
      }),
      this.prisma.loginAttempt.count({ where: { success: false, at: { gte: since } } }),
      this.prisma.loginAttempt.count({ where: { success: true, at: { gte: since } } }),
      this.prisma.loginAttempt.findMany({ where: { success: false, at: { gte: since } }, distinct: ['ip'], select: { ip: true } }),
      this.prisma.user.findMany({ where: { role: 'super_admin' }, select: { id: true, name: true, email: true, active: true, lastSeenAt: true, mustChangePassword: true }, orderBy: { createdAt: 'asc' } }),
    ]);
    const mfa = await this.prisma.mfaTotp.findMany({ where: { userId: { in: admins.map((a) => a.id) } }, select: { userId: true, confirmed: true } });
    const codes = await this.prisma.mfaRecoveryCode.groupBy({ by: ['userId'], where: { userId: { in: admins.map((a) => a.id) } }, _count: { _all: true } });
    return {
      stats: { failures24h: failures, successes24h: successes, suspiciousIps24h: ips.length, locked: locked.length },
      locked,
      attempts,
      admins: admins.map((a) => ({
        ...a,
        mfaEnabled: mfa.some((m) => m.userId === a.id && m.confirmed),
        recoveryCodesLeft: codes.find((c) => c.userId === a.id)?._count._all ?? 0,
      })),
    };
  }

  /** Déverrouille une adresse (y compris une adresse sans compte, ciblée par des essais). */
  @Post('security/unlock')
  @HttpCode(200)
  async unlock(@CurrentUser() admin: AuthUser, @Body({ schema: unlockSchema }) body: z.infer<typeof unlockSchema>) {
    await this.security.clear(body.email);
    await this.audit.log(admin, { action: 'security.unlock', summary: `Connexion déverrouillée pour ${body.email}` });
    return { ok: true };
  }

  @Get('errors')
  async errors(@Query({ schema: errorsQuery }) query: z.infer<typeof errorsQuery>) {
    const where: Prisma.ErrorLogWhereInput = {
      ...(query.state === 'ouvertes' ? { resolvedAt: null } : query.state === 'resolues' ? { resolvedAt: { not: null } } : {}),
      ...(query.source !== 'toutes' ? { source: query.source } : {}),
    };
    const [items, total, open, open24h] = await Promise.all([
      this.prisma.errorLog.findMany({ where, orderBy: { lastAt: 'desc' }, skip: (query.page - 1) * PAGE_SIZE, take: PAGE_SIZE, omit: { stack: true } }),
      this.prisma.errorLog.count({ where }),
      this.prisma.errorLog.count({ where: { resolvedAt: null } }),
      this.prisma.errorLog.count({ where: { resolvedAt: null, lastAt: { gte: new Date(Date.now() - 86_400_000) } } }),
    ]);
    const ids = [...new Set(items.map((i) => i.lastRestaurantId).filter((v): v is string => !!v))];
    const names = new Map((await this.prisma.restaurant.findMany({ where: { id: { in: ids } }, select: { id: true, name: true } })).map((r) => [r.id, r.name]));
    return {
      items: items.map((i) => ({ ...i, restaurantName: i.lastRestaurantId ? names.get(i.lastRestaurantId) ?? null : null })),
      total, page: query.page, pageSize: PAGE_SIZE, counts: { open, open24h },
    };
  }

  @Get('errors/:id')
  async error(@Param('id') id: string) {
    const e = await this.prisma.errorLog.findUnique({ where: { id } });
    if (!e) throw notFound('Erreur');
    return e;
  }

  @Post('errors/:id/resolve')
  @HttpCode(200)
  async resolve(@CurrentUser() admin: AuthUser, @Param('id') id: string) {
    const e = await this.prisma.errorLog.update({ where: { id }, data: { resolvedAt: new Date(), resolvedBy: admin.name }, omit: { stack: true } }).catch(() => {
      throw notFound('Erreur');
    });
    await this.audit.log(admin, { action: 'error.resolve', summary: `Erreur marquée résolue : ${e.message.slice(0, 120)}`, targetType: 'error', targetId: id });
    return e;
  }

  @Post('errors/:id/reopen')
  @HttpCode(200)
  async reopen(@Param('id') id: string) {
    return this.prisma.errorLog.update({ where: { id }, data: { resolvedAt: null, resolvedBy: null }, omit: { stack: true } }).catch(() => {
      throw notFound('Erreur');
    });
  }
}
