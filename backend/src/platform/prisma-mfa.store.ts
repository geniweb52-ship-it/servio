import { Injectable } from '@nestjs/common';
import { AuthenticationStorage, type MfaStore, type TotpRecord } from '@nestjs/authentication';
import { PrismaService } from '../prisma/prisma.service.js';

/**
 * Stockage PostgreSQL de la double authentification (MfaService de @nestjs/authentication).
 * Les quatre écritures sensibles (saveTotp, claimTotpStep, consumeRecoveryCode, recordMfaFailure)
 * sont des écritures uniques et conditionnelles : un code ne sert qu'une fois, même envoyé deux fois
 * en même temps, et une rafale d'essais ne contourne pas le verrouillage.
 */
@Injectable()
export class PrismaMfaStore implements MfaStore {
  constructor(private readonly prisma: PrismaService, storage: AuthenticationStorage) {
    storage.registerSource({ mfa: this });
  }

  async getTotp(userId: string): Promise<TotpRecord | undefined> {
    const r = await this.prisma.mfaTotp.findUnique({ where: { userId } });
    if (!r) return undefined;
    return {
      secret: r.secret,
      confirmed: r.confirmed,
      ...(r.pendingSecret != null ? { pendingSecret: r.pendingSecret } : {}),
      ...(r.lastUsedStep != null ? { lastUsedStep: r.lastUsedStep } : {}),
    };
  }

  async saveTotp(userId: string, record: TotpRecord | null): Promise<void> {
    if (!record) {
      await this.prisma.mfaTotp.deleteMany({ where: { userId } });
      return;
    }
    // Upsert en une instruction ; lastUsedStep ne redescend jamais (GREATEST ignore les NULL).
    await this.prisma.$executeRaw`
      INSERT INTO "MfaTotp" ("userId", "secret", "confirmed", "pendingSecret", "lastUsedStep")
      VALUES (${userId}, ${record.secret}, ${record.confirmed}, ${record.pendingSecret ?? null}, ${record.lastUsedStep ?? null}::int)
      ON CONFLICT ("userId") DO UPDATE SET
        "secret" = EXCLUDED."secret",
        "confirmed" = EXCLUDED."confirmed",
        "pendingSecret" = EXCLUDED."pendingSecret",
        "lastUsedStep" = GREATEST("MfaTotp"."lastUsedStep", EXCLUDED."lastUsedStep")`;
  }

  async claimTotpStep(userId: string, step: number): Promise<boolean> {
    const n = await this.prisma.$executeRaw`
      UPDATE "MfaTotp" SET "lastUsedStep" = ${step}::int
      WHERE "userId" = ${userId} AND ("lastUsedStep" IS NULL OR "lastUsedStep" < ${step}::int)`;
    return n === 1;
  }

  async saveRecoveryCodes(userId: string, hashes: string[]): Promise<void> {
    await this.prisma.$transaction([
      this.prisma.mfaRecoveryCode.deleteMany({ where: { userId } }),
      this.prisma.mfaRecoveryCode.createMany({ data: hashes.map((hash) => ({ userId, hash })), skipDuplicates: true }),
    ]);
  }

  async consumeRecoveryCode(userId: string, hash: string): Promise<boolean> {
    const { count } = await this.prisma.mfaRecoveryCode.deleteMany({ where: { userId, hash } });
    return count === 1;
  }

  countRecoveryCodes(userId: string): Promise<number> {
    return this.prisma.mfaRecoveryCode.count({ where: { userId } });
  }

  async recordMfaFailure(userId: string, windowMs: number, now: number): Promise<number> {
    await this.prisma.mfaFailure.create({ data: { userId, at: BigInt(now) } });
    return this.countMfaFailures(userId, windowMs, now);
  }

  countMfaFailures(userId: string, windowMs: number, now: number): Promise<number> {
    return this.prisma.mfaFailure.count({ where: { userId, at: { gt: BigInt(now - windowMs) } } });
  }

  async clearMfaFailures(userId: string): Promise<void> {
    await this.prisma.mfaFailure.deleteMany({ where: { userId } });
  }
}
