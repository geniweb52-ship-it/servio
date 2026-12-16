import { BadRequestException, Body, ConflictException, Controller, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser, MfaService, PasswordHasher } from '@nestjs/authentication';
import { z } from 'zod';
import type { AuthUser } from '../auth/auth.types.js';
import { isUniqueViolation, notFound } from '../common/serialize.js';
import type { Prisma, Role } from '../generated/prisma/client.js';
import { AuditService } from '../platform/audit.service.js';
import { LoginSecurityService } from '../platform/login-security.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AdminOnly, PAGE_SIZE, pageSchema, temporaryPassword } from './admin.shared.js';

const ROLE_LABEL: Record<Role, string> = { super_admin: 'Super-admin', gerant: 'Gérant', manager: 'Manager', caissier: 'Caissier', cuisine: 'Cuisine' };
const email = z.string().trim().toLowerCase().pipe(z.email({ message: 'Adresse e-mail invalide.' }));

const listSchema = z.object({
  q: z.string().trim().max(100).optional(),
  role: z.enum(['super_admin', 'gerant', 'manager', 'caissier', 'cuisine', 'tous']).default('tous'),
  status: z.enum(['tous', 'actifs', 'desactives', 'verrouilles', 'mot_de_passe_temporaire']).default('tous'),
  page: pageSchema,
});
const updateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email,
  phone: z.string().trim().max(30),
  role: z.enum(['gerant', 'manager', 'caissier', 'cuisine'], { message: 'Rôle inconnu.' }),
  active: z.boolean(),
}).partial();
const createAdminSchema = z.object({
  name: z.string().trim().min(2, 'Indiquez le nom.').max(80),
  email,
  phone: z.string().trim().max(30).default(''),
});

const userSelect = {
  id: true, name: true, email: true, phone: true, role: true, active: true, lastSeenAt: true, createdAt: true,
  mustChangePassword: true, sessionsRevokedAt: true, restaurantId: true,
  restaurant: { select: { id: true, name: true, slug: true, archivedAt: true } },
} satisfies Prisma.UserSelect;

/** Espace All-In-Tech — tous les comptes de la plateforme, et les comptes super-admin. */
@AdminOnly()
@Controller('admin')
export class AdminAccountsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly hasher: PasswordHasher,
    private readonly mfa: MfaService,
    private readonly security: LoginSecurityService,
    private readonly audit: AuditService,
  ) {}

  @Get('users')
  async list(@Query({ schema: listSchema }) query: z.infer<typeof listSchema>) {
    const locked = await this.security.lockedEmails();
    const lockedSet = new Set(locked.map((l) => l.email));
    const where: Prisma.UserWhereInput = {
      ...(query.role !== 'tous' ? { role: query.role } : {}),
      ...(query.status === 'actifs' ? { active: true } : query.status === 'desactives' ? { active: false } : {}),
      ...(query.status === 'verrouilles' ? { email: { in: [...lockedSet] } } : {}),
      ...(query.status === 'mot_de_passe_temporaire' ? { mustChangePassword: true } : {}),
      ...(query.q
        ? {
            OR: [
              { name: { contains: query.q, mode: 'insensitive' } },
              { email: { contains: query.q, mode: 'insensitive' } },
              { phone: { contains: query.q } },
              { restaurant: { name: { contains: query.q, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };
    const [items, total, byRole] = await Promise.all([
      this.prisma.user.findMany({ where, select: userSelect, orderBy: [{ lastSeenAt: { sort: 'desc', nulls: 'last' } }, { createdAt: 'desc' }], skip: (query.page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
      this.prisma.user.count({ where }),
      this.prisma.user.groupBy({ by: ['role'], _count: { _all: true } }),
    ]);
    const admins = items.filter((u) => u.role === 'super_admin').map((u) => u.id);
    const mfa = new Set((await this.prisma.mfaTotp.findMany({ where: { userId: { in: admins }, confirmed: true }, select: { userId: true } })).map((m) => m.userId));
    return {
      items: items.map(({ sessionsRevokedAt: _s, ...u }) => ({ ...u, locked: lockedSet.has(u.email), mfaEnabled: u.role === 'super_admin' ? mfa.has(u.id) : undefined })),
      total, page: query.page, pageSize: PAGE_SIZE,
      counts: { ...Object.fromEntries(byRole.map((r) => [r.role, r._count._all])), locked: locked.length },
    };
  }

  /**
   * Modifier un compte. Garde-fous : un restaurant garde au moins un gérant actif ;
   * on ne se désactive pas soi-même ; il reste toujours un super-admin actif.
   */
  @Patch('users/:id')
  async update(@CurrentUser() admin: AuthUser, @Param('id') id: string, @Body({ schema: updateSchema }) body: z.infer<typeof updateSchema>) {
    const target = await this.prisma.user.findUnique({ where: { id }, select: userSelect });
    if (!target) throw notFound('Compte');
    if (target.role === 'super_admin' && body.role) throw new BadRequestException("Le rôle d'un super-admin ne se change pas.");
    if (body.active === false && id === admin.id) throw new BadRequestException('Vous ne pouvez pas désactiver votre propre compte.');
    if (target.role === 'super_admin' && body.active === false) {
      const others = await this.prisma.user.count({ where: { role: 'super_admin', active: true, id: { not: id } } });
      if (!others) throw new ConflictException('Il doit rester au moins un super-admin actif.');
    }
    const losesManager = target.role === 'gerant' && target.active && (body.active === false || (body.role && body.role !== 'gerant'));
    if (losesManager && target.restaurantId) {
      const others = await this.prisma.user.count({ where: { restaurantId: target.restaurantId, role: 'gerant', active: true, id: { not: id } } });
      if (!others) throw new ConflictException('Ce restaurant doit garder au moins un gérant actif. Nommez d’abord un autre gérant.');
    }
    try {
      const u = await this.prisma.user.update({ where: { id }, data: body, select: userSelect });
      const changes = [
        body.active === false && 'désactivé', body.active === true && 'réactivé',
        body.role && `rôle : ${ROLE_LABEL[body.role]}`, body.email && `e-mail : ${body.email}`, body.name && 'nom', body.phone !== undefined && 'téléphone',
      ].filter(Boolean).join(', ');
      await this.audit.log(admin, { action: 'user.update', summary: `Compte ${target.email} modifié (${changes})`, targetType: 'user', targetId: id, restaurantId: target.restaurantId, details: body });
      const { sessionsRevokedAt: _s, ...rest } = u;
      return rest;
    } catch (e) {
      if (isUniqueViolation(e)) throw new ConflictException('Un autre compte utilise déjà cette adresse e-mail.');
      throw e;
    }
  }

  /**
   * Mot de passe temporaire (affiché une seule fois) : l'utilisateur devra le changer à sa prochaine connexion.
   * Ses appareils sont déconnectés et son éventuel verrouillage levé.
   */
  @Post('users/:id/reset-password')
  @HttpCode(200)
  async resetPassword(@CurrentUser() admin: AuthUser, @Param('id') id: string) {
    if (id === admin.id) throw new BadRequestException('Changez votre propre mot de passe depuis « Mon compte ».');
    const target = await this.prisma.user.findUnique({ where: { id }, select: { email: true, restaurantId: true } });
    if (!target) throw notFound('Compte');
    const password = temporaryPassword();
    await this.prisma.user.update({
      where: { id },
      data: { passwordHash: await this.hasher.hash(password), mustChangePassword: true, sessionsRevokedAt: new Date() },
    });
    await this.security.clear(target.email);
    await this.audit.log(admin, { action: 'user.reset_password', summary: `Mot de passe temporaire créé pour ${target.email}`, targetType: 'user', targetId: id, restaurantId: target.restaurantId });
    return { temporaryPassword: password };
  }

  /** Déconnecter partout : tous les jetons déjà émis pour ce compte sont refusés. */
  @Post('users/:id/revoke-sessions')
  @HttpCode(200)
  async revoke(@CurrentUser() admin: AuthUser, @Param('id') id: string) {
    if (id === admin.id) throw new BadRequestException('Utilisez « Se déconnecter » pour votre propre compte.');
    const target = await this.prisma.user.update({ where: { id }, data: { sessionsRevokedAt: new Date() }, select: { email: true, restaurantId: true } }).catch(() => {
      throw notFound('Compte');
    });
    await this.audit.log(admin, { action: 'user.revoke_sessions', summary: `${target.email} déconnecté de tous ses appareils`, targetType: 'user', targetId: id, restaurantId: target.restaurantId });
    return { ok: true };
  }

  /** Lève le verrouillage après trop de mauvais mots de passe. */
  @Post('users/:id/unlock')
  @HttpCode(200)
  async unlock(@CurrentUser() admin: AuthUser, @Param('id') id: string) {
    const target = await this.prisma.user.findUnique({ where: { id }, select: { email: true, restaurantId: true } });
    if (!target) throw notFound('Compte');
    await this.security.clear(target.email);
    await this.audit.log(admin, { action: 'user.unlock', summary: `Connexion déverrouillée pour ${target.email}`, targetType: 'user', targetId: id, restaurantId: target.restaurantId });
    return { ok: true };
  }

  /** Super-admin qui a perdu son téléphone : sa double authentification est à refaire à la prochaine connexion. */
  @Post('users/:id/reset-2fa')
  @HttpCode(200)
  async resetMfa(@CurrentUser() admin: AuthUser, @Param('id') id: string) {
    if (id === admin.id) throw new BadRequestException('Un autre super-admin doit le faire pour vous.');
    const target = await this.prisma.user.findUnique({ where: { id }, select: { email: true, role: true } });
    if (!target) throw notFound('Compte');
    if (target.role !== 'super_admin') throw new BadRequestException('Seuls les super-admins ont une double authentification.');
    await this.mfa.disable(id);
    await this.prisma.user.update({ where: { id }, data: { sessionsRevokedAt: new Date() } });
    await this.audit.log(admin, { action: 'user.reset_2fa', summary: `Double authentification réinitialisée pour ${target.email}`, targetType: 'user', targetId: id });
    return { ok: true };
  }

  /** Nouveau super-admin : mot de passe temporaire, double authentification à configurer à la première connexion. */
  @Post('admins')
  async createAdmin(@CurrentUser() admin: AuthUser, @Body({ schema: createAdminSchema }) body: z.infer<typeof createAdminSchema>) {
    const password = temporaryPassword();
    try {
      const user = await this.prisma.user.create({
        data: { ...body, role: 'super_admin', restaurantId: null, passwordHash: await this.hasher.hash(password), mustChangePassword: true },
        select: { id: true, name: true, email: true, role: true },
      });
      await this.audit.log(admin, { action: 'admin.create', summary: `Super-admin créé : ${user.email}`, targetType: 'user', targetId: user.id });
      return { user, temporaryPassword: password };
    } catch (e) {
      if (isUniqueViolation(e)) throw new ConflictException('Un compte existe déjà avec cette adresse e-mail.');
      throw e;
    }
  }
}
