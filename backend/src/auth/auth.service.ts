import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { LoginInput, RegisterInput } from './auth.schemas.js';
import { toSessionUser, type AuthUser } from './auth.types.js';
import { withAccess } from '../subscription/subscription.access.js';

/** Durée de l'essai gratuit (identique à TRIAL_DAYS côté frontend). */
export const TRIAL_DAYS = 3;

const userSelect = {
  id: true, name: true, email: true, role: true, restaurantId: true, mustChangePassword: true,
  restaurant: { select: { name: true } },
} satisfies Prisma.UserSelect;

type SelectedUser = Prisma.UserGetPayload<{ select: typeof userSelect }>;

function toAuthUser(u: SelectedUser): AuthUser {
  return {
    id: u.id, name: u.name, email: u.email, role: u.role, restaurantId: u.restaurantId, restaurantName: u.restaurant?.name ?? null,
    mustChangePassword: u.mustChangePassword, support: null,
  };
}

/** « Chez Fatou » → « chez-fatou » (lien public du mini-site : /r/{slug}). */
export function slugify(name: string): string {
  const base = name
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return base || 'restaurant';
}

function isUniqueViolation(e: unknown): e is Prisma.PrismaClientKnownRequestError {
  return e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002';
}

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService, private readonly passwordHasher: PasswordHasher) {}

  /**
   * Utilisateur actif, ou null (compte supprimé ou désactivé). Appelé à chaque requête authentifiée.
   * `issuedAt` (iat du jeton, en secondes) : un jeton émis avant une déconnexion forcée, ou dans la même seconde, est refusé.
   */
  async findActiveUser(id: string, issuedAt?: number): Promise<AuthUser | null> {
    const u = await this.prisma.user.findFirst({ where: { id, active: true }, select: { ...userSelect, sessionsRevokedAt: true } });
    if (!u) return null;
    if (issuedAt !== undefined && u.sessionsRevokedAt && issuedAt <= Math.floor(u.sessionsRevokedAt.getTime() / 1000)) return null;
    return toAuthUser(u);
  }

  /** Vue « gérant » d'un restaurant pour un super-admin en mode support (lecture seule, voir AccountStateGuard). */
  async supportView(admin: AuthUser, restaurantId: string, expiresAt: number): Promise<AuthUser | null> {
    const r = await this.prisma.restaurant.findUnique({ where: { id: restaurantId }, select: { name: true } });
    if (!r) return null;
    return {
      id: admin.id, name: admin.name, email: admin.email, role: 'gerant', restaurantId, restaurantName: r.name,
      mustChangePassword: false, support: { adminId: admin.id, adminName: admin.name, expiresAt },
    };
  }

  /**
   * Changement de mot de passe par l'utilisateur lui-même. Déconnecte ses autres appareils
   * (jetons antérieurs refusés) ; l'appelant émet ensuite un nouveau jeton.
   */
  async changePassword(userId: string, current: string, next: string) {
    const found = await this.prisma.user.findUnique({ where: { id: userId }, select: { passwordHash: true } });
    if (!found || !(await this.passwordHasher.verify(current, found.passwordHash))) {
      throw new BadRequestException('Mot de passe actuel incorrect.');
    }
    if (current === next) throw new BadRequestException("Le nouveau mot de passe doit être différent de l'ancien.");
    await this.prisma.user.update({
      where: { id: userId },
      // une seconde en arrière : le nouveau jeton, émis juste après, reste valide
      data: { passwordHash: await this.passwordHasher.hash(next), mustChangePassword: false, sessionsRevokedAt: new Date(Date.now() - 1000) },
    });
  }

  /**
   * L'utilisateur si l'e-mail ET le mot de passe sont bons, sinon null.
   * Le hash est vérifié même si l'e-mail est inconnu : le temps de réponse ne révèle pas quels comptes existent.
   */
  async verifyCredentials({ email, password }: LoginInput): Promise<AuthUser | null> {
    const found = await this.prisma.user.findUnique({ where: { email }, select: { ...userSelect, passwordHash: true, active: true } });
    const valid = await this.passwordHasher.verify(password, found?.passwordHash);
    if (!valid || !found || !found.active) return null;

    const data: Prisma.UserUpdateInput = { lastSeenAt: new Date() };
    if (this.passwordHasher.needsRehash(found.passwordHash)) data.passwordHash = await this.passwordHasher.hash(password);
    await this.prisma.user.update({ where: { id: found.id }, data });
    return toAuthUser(found);
  }

  /**
   * Inscription : crée le restaurant, son compte gérant et l'essai gratuit, en une seule transaction.
   * Si une étape échoue, rien n'est créé.
   */
  async register(input: RegisterInput): Promise<AuthUser> {
    const passwordHash = await this.passwordHasher.hash(input.password);
    const renewsAt = new Date(Date.now() + TRIAL_DAYS * 24 * 3600 * 1000);
    const base = slugify(input.restaurantName);

    // Le slug doit être unique : « chez-fatou », puis « chez-fatou-2 », etc.
    for (let attempt = 0; attempt < 5; attempt++) {
      const slug = await this.freeSlug(base, attempt);
      try {
        const user = await this.prisma.$transaction(async (tx) => {
          const restaurant = await tx.restaurant.create({
            data: {
              name: input.restaurantName, slug, type: input.type, city: input.city, phone: input.phone,
              // Essai gratuit sans offre : elle sera choisie et payée auprès d'All-In-Tech à la fin de l'essai.
              subscription: { create: { status: 'essai', renewsAt } },
            },
          });
          return tx.user.create({
            data: {
              restaurantId: restaurant.id, name: input.ownerName, email: input.email, phone: input.phone,
              passwordHash, role: 'gerant', lastSeenAt: new Date(),
            },
            select: userSelect,
          });
        });
        return toAuthUser(user);
      } catch (e) {
        if (!isUniqueViolation(e)) throw e;
        // Avec l'adaptateur pg, le champ fautif est dans meta (forme variable) : on cherche dans tout le détail.
        if (`${JSON.stringify(e.meta ?? {})} ${e.message}`.includes('email')) {
          throw new ConflictException('Un compte existe déjà avec cette adresse e-mail. Connectez-vous.');
        }
        // Slug pris entre-temps par une inscription simultanée : on réessaie avec le suivant.
      }
    }
    throw new ConflictException('Impossible de créer le lien du restaurant. Réessayez avec un autre nom.');
  }

  private async freeSlug(base: string, attempt: number): Promise<string> {
    const taken = await this.prisma.restaurant.findMany({
      where: { slug: { startsWith: base } },
      select: { slug: true },
    });
    const used = new Set(taken.map((r) => r.slug));
    if (!used.has(base) && attempt === 0) return base;
    let n = 2;
    while (used.has(`${base}-${n}`)) n++;
    return `${base}-${n + attempt}`;
  }

  /** Profil complet pour l'espace connecté : utilisateur, restaurant et abonnement. */
  async me(user: AuthUser) {
    if (!user.restaurantId) return { user: toSessionUser(user), restaurant: null, subscription: null };
    const restaurant = await this.prisma.restaurant.findUniqueOrThrow({
      where: { id: user.restaurantId },
      include: { subscription: true },
    });
    const { subscription, nextOrderNumber: _n, ...rest } = restaurant;
    return { user: toSessionUser(user), restaurant: rest, subscription: subscription ? withAccess(subscription) : null };
  }
}
