import { Injectable } from '@nestjs/common';
import { requestMeta } from '../common/request-context.js';
import { PrismaService } from '../prisma/prisma.service.js';

export const MAX_LOGIN_FAILURES = 5;
export const LOCK_MINUTES = 15;

export type LoginReason = 'ok' | 'mauvais_identifiants' | 'verrouille' | 'code_2fa_incorrect';

/**
 * Verrouillage des connexions : 5 mauvais mots de passe pour une même adresse en 15 minutes
 * bloquent cette adresse 15 minutes. Compté par adresse e-mail, que le compte existe ou non :
 * le verrouillage ne révèle pas quelles adresses sont inscrites.
 */
@Injectable()
export class LoginSecurityService {
  constructor(private readonly prisma: PrismaService) {}

  private since() {
    return new Date(Date.now() - LOCK_MINUTES * 60_000);
  }

  async isLocked(email: string): Promise<boolean> {
    const failures = await this.prisma.loginAttempt.count({
      where: { email, success: false, cleared: false, reason: 'mauvais_identifiants', at: { gte: this.since() } },
    });
    return failures >= MAX_LOGIN_FAILURES;
  }

  /** Adresses actuellement verrouillées (page Sécurité). */
  async lockedEmails(): Promise<{ email: string; failures: number; lastAt: Date }[]> {
    const rows = await this.prisma.loginAttempt.groupBy({
      by: ['email'],
      where: { success: false, cleared: false, reason: 'mauvais_identifiants', at: { gte: this.since() } },
      _count: { _all: true },
      _max: { at: true },
    });
    return rows
      .filter((r) => r._count._all >= MAX_LOGIN_FAILURES)
      .map((r) => ({ email: r.email, failures: r._count._all, lastAt: r._max.at! }));
  }

  async record(email: string, success: boolean, reason: LoginReason, userId?: string) {
    const meta = requestMeta();
    await this.prisma.loginAttempt.create({
      data: { email, success, reason, userId: userId ?? null, ip: meta?.ip ?? null, userAgent: meta?.userAgent ?? null },
    });
    if (success) await this.clear(email);
  }

  /** Oublie les échecs (connexion réussie, ou déverrouillage par All-In-Tech). */
  async clear(email: string) {
    await this.prisma.loginAttempt.updateMany({ where: { email, success: false, cleared: false }, data: { cleared: true } });
  }
}
