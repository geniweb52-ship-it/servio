import { BadRequestException, Body, Controller, Delete, ForbiddenException, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { CurrentUser, PasswordHasher } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { z } from 'zod';
import type { AuthUser } from '../auth/auth.types.js';
import { RestaurantPolicy } from '../auth/policies.js';
import { conflict, isUniqueViolation, limitReached, notFound } from '../common/serialize.js';
import { temporaryPassword } from '../common/temporary-password.js';
import type { Prisma } from '../generated/prisma/client.js';
import { AuditService } from '../platform/audit.service.js';
import { LoginSecurityService } from '../platform/login-security.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { planLimits } from '../subscription/limits.js';

/** Rôles que le gérant peut donner : jamais « gérant » ni super-admin. */
const staffRole = z.enum(['manager', 'caissier', 'cuisine'], { message: 'Rôle invalide.' });

const memberSchema = z.object({
  name: z.string().trim().min(2, 'Indiquez le nom.').max(60),
  email: z.string().trim().toLowerCase().email('Adresse e-mail invalide.').max(120),
  phone: z.string().trim().max(30).default(''),
  role: staffRole,
});
const updateSchema = memberSchema.partial().extend({ active: z.boolean().optional() });

/** StaffMember du frontend (+ mustChangePassword : la personne ne s'est pas encore connectée avec son vrai mot de passe). */
const select = {
  id: true, name: true, email: true, phone: true, role: true, active: true, lastSeenAt: true, createdAt: true, mustChangePassword: true,
} as const;

const ROLE_LABEL: Record<string, string> = { gerant: 'gérant', manager: 'manager', caissier: 'caissier', cuisine: 'cuisine' };
const emailTaken = () => conflict('Cette adresse e-mail est déjà utilisée par un autre compte SERVIO.');

/**
 * Équipe du restaurant, gérée par le gérant (étape 7, hors docs/backend.md).
 * L'accès se donne par un mot de passe temporaire affiché une seule fois, à changer à la première connexion.
 */
@Controller('team')
export class TeamController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly hasher: PasswordHasher,
    private readonly audit: AuditService,
    private readonly security: LoginSecurityService,
  ) {}

  @Can(RestaurantPolicy, 'manageTeam')
  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.prisma.user.findMany({ where: { restaurantId: user.restaurantId! }, select, orderBy: [{ role: 'asc' }, { createdAt: 'asc' }] });
  }

  /** Ajoute un membre et renvoie son mot de passe temporaire (jamais stocké en clair, jamais renvoyé ensuite). */
  @Can(RestaurantPolicy, 'manageTeam')
  @Post()
  async create(@CurrentUser() user: AuthUser, @Body({ schema: memberSchema }) body: z.infer<typeof memberSchema>) {
    const restaurantId = user.restaurantId!;
    const password = temporaryPassword();
    const passwordHash = await this.hasher.hash(password);
    try {
      const member = await this.prisma.$transaction(async (tx) => {
        await this.checkSeat(tx, restaurantId);
        return tx.user.create({ data: { ...body, restaurantId, passwordHash, mustChangePassword: true }, select });
      });
      await this.audit.log(user, {
        action: 'team.add', summary: `${member.name} ajouté(e) à l'équipe (${ROLE_LABEL[member.role]})`,
        targetType: 'user', targetId: member.id, restaurantId,
      });
      return { member, temporaryPassword: password };
    } catch (e) {
      if (isUniqueViolation(e)) throw emailTaken();
      throw e;
    }
  }

  @Can(RestaurantPolicy, 'manageTeam')
  @Patch(':id')
  async update(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body({ schema: updateSchema }) body: z.infer<typeof updateSchema>) {
    const restaurantId = user.restaurantId!;
    const target = await this.member(restaurantId, id);
    if (target.id === user.id && (body.role !== undefined || body.active === false)) {
      throw new BadRequestException('Vous ne pouvez ni changer votre propre rôle ni désactiver votre propre accès.');
    }
    if (target.role === 'gerant' && target.id !== user.id) throw new ForbiddenException('Le compte du gérant ne se modifie pas ici.');

    const data: Prisma.UserUpdateInput = { ...body };
    // Désactivé, ou rôle changé : les jetons déjà émis sont refusés et le direct est coupé sous une minute.
    if ((body.active === false && target.active) || (body.role && body.role !== target.role)) data.sessionsRevokedAt = new Date();
    try {
      const member = await this.prisma.$transaction(async (tx) => {
        if (body.active === true && !target.active) await this.checkSeat(tx, restaurantId);
        return tx.user.update({ where: { id }, data, select });
      });
      const changes = [
        body.active === false && target.active ? 'accès désactivé' : null,
        body.active === true && !target.active ? 'accès réactivé' : null,
        body.role && body.role !== target.role ? `rôle : ${ROLE_LABEL[target.role]} → ${ROLE_LABEL[body.role]}` : null,
      ].filter(Boolean);
      await this.audit.log(user, {
        action: 'team.update', summary: `${member.name} : ${changes.length ? changes.join(', ') : 'fiche modifiée'}`,
        targetType: 'user', targetId: id, restaurantId,
      });
      return member;
    } catch (e) {
      if (isUniqueViolation(e)) throw emailTaken();
      throw e;
    }
  }

  /** Mot de passe oublié par un employé : nouveau mot de passe temporaire, anciennes connexions coupées. */
  @Can(RestaurantPolicy, 'manageTeam')
  @Post(':id/reset-password')
  @HttpCode(200)
  async resetPassword(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    const target = await this.member(user.restaurantId!, id);
    if (target.id === user.id) throw new BadRequestException('Changez votre propre mot de passe depuis votre profil.');
    if (target.role === 'gerant') throw new ForbiddenException('Le compte du gérant ne se modifie pas ici.');
    const password = temporaryPassword();
    await this.prisma.user.update({
      where: { id },
      data: { passwordHash: await this.hasher.hash(password), mustChangePassword: true, sessionsRevokedAt: new Date() },
    });
    await this.security.clear(target.email);
    await this.audit.log(user, { action: 'team.reset_password', summary: `Nouveau mot de passe temporaire pour ${target.name}`, targetType: 'user', targetId: id, restaurantId: user.restaurantId });
    return { temporaryPassword: password };
  }

  /** Retire un membre : compte supprimé, e-mail libéré. L'historique garde son nom (copié au moment des actions). */
  @Can(RestaurantPolicy, 'manageTeam')
  @Delete(':id')
  @HttpCode(204)
  async remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    const target = await this.member(user.restaurantId!, id);
    if (target.id === user.id) throw new BadRequestException('Vous ne pouvez pas retirer votre propre compte.');
    if (target.role === 'gerant') throw new ForbiddenException('Le compte du gérant ne peut pas être retiré.');
    await this.prisma.user.deleteMany({ where: { id, restaurantId: user.restaurantId! } });
    await this.audit.log(user, {
      action: 'team.remove', summary: `${target.name} (${target.email}) retiré(e) de l'équipe`,
      targetType: 'user', targetId: id, restaurantId: user.restaurantId,
    });
  }

  private async member(restaurantId: string, id: string) {
    const m = await this.prisma.user.findFirst({ where: { id, restaurantId }, select: { id: true, name: true, email: true, role: true, active: true } });
    if (!m) throw notFound('Membre');
    return m;
  }

  /**
   * Place libre dans l'offre (membres actifs, gérant compris). La ligne du restaurant est verrouillée :
   * deux ajouts simultanés ne peuvent pas dépasser la limite.
   */
  private async checkSeat(tx: Prisma.TransactionClient, restaurantId: string) {
    await tx.$queryRaw`SELECT 1 FROM "Restaurant" WHERE id = ${restaurantId} FOR UPDATE`;
    const { users: max } = await planLimits(tx as unknown as PrismaService, restaurantId);
    if (max !== null && (await tx.user.count({ where: { restaurantId, active: true } })) >= max) throw limitReached('membres actifs', max);
  }
}
