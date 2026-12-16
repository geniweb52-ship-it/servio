import { createHmac } from 'node:crypto';
import type { INestApplication } from '@nestjs/common';
import { MfaService, TokenService } from '@nestjs/authentication';
import { PrismaService } from '../src/prisma/prisma.service.js';

/** Base32 (RFC 4648) → octets. */
function base32Decode(input: string): Buffer {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  let bits = '';
  for (const c of input.replace(/=+$/, '').toUpperCase()) bits += alphabet.indexOf(c).toString(2).padStart(5, '0');
  const bytes = bits.match(/.{8}/g) ?? [];
  return Buffer.from(bytes.map((b) => parseInt(b, 2)));
}

/** Code TOTP (RFC 6238, SHA-1, 6 chiffres, 30 s) pour un pas de temps donné. */
export function totp(secret: string, step: number): string {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const h = createHmac('sha1', base32Decode(secret)).update(counter).digest();
  const o = h[h.length - 1] & 0xf;
  const n = ((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(n % 1_000_000).padStart(6, '0');
}

export const currentStep = () => Math.floor(Date.now() / 30_000);

/**
 * Super-admin de test avec la double authentification activée.
 * `nextCode()` donne des codes valides et toujours croissants (chaque pas n'est accepté qu'une fois) :
 * 3 codes disponibles par tranche de 30 s (fenêtre ±1).
 */
export async function createMfaAdmin(app: INestApplication, email: string, extra: { passwordHash?: string } = {}) {
  const prisma = app.get(PrismaService);
  const mfa = app.get(MfaService);
  const user = await prisma.user.create({ data: { email, name: 'Admin test', passwordHash: extra.passwordHash ?? 'x', role: 'super_admin' } });
  const { secret } = await mfa.enroll(user.id, email);
  let last = currentStep() - 2;
  const nextCode = () => {
    last = Math.max(last + 1, currentStep() - 1);
    if (last > currentStep() + 1) throw new Error('Plus de code TOTP disponible : créez un autre admin de test.');
    return totp(secret, last);
  };
  if (!(await mfa.confirm(user.id, nextCode()))) throw new Error('Confirmation TOTP refusée');
  const { accessToken } = await app.get(TokenService).issue(user.id, { secondFactor: { code: nextCode() } });
  return { user, secret, token: accessToken, nextCode };
}

/** Supprime les données 2FA de comptes de test disparus. */
export async function cleanupMfa(prisma: PrismaService) {
  await prisma.$executeRaw`DELETE FROM "MfaTotp" WHERE "userId" NOT IN (SELECT id FROM "User")`;
  await prisma.$executeRaw`DELETE FROM "MfaRecoveryCode" WHERE "userId" NOT IN (SELECT id FROM "User")`;
  await prisma.$executeRaw`DELETE FROM "MfaFailure" WHERE "userId" NOT IN (SELECT id FROM "User")`;
  await prisma.$executeRaw`DELETE FROM "MfaChallenge" WHERE "userId" NOT IN (SELECT id FROM "User")`;
}
