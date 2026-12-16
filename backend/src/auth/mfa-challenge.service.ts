import { createHash, randomBytes } from 'node:crypto';
import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

export type ChallengePurpose = 'setup' | 'verify';
const TTL_MS = 10 * 60_000;
const hash = (token: string) => createHash('sha256').update(token).digest('hex');

/**
 * Ticket remis après un mot de passe correct, en attendant le code à 6 chiffres.
 * Seul son hash est stocké ; il expire au bout de 10 minutes et ne donne accès à rien d'autre.
 */
@Injectable()
export class MfaChallengeService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, purpose: ChallengePurpose): Promise<string> {
    const token = randomBytes(32).toString('base64url');
    await this.prisma.mfaChallenge.deleteMany({ where: { OR: [{ expiresAt: { lt: new Date() } }, { userId }] } });
    await this.prisma.mfaChallenge.create({ data: { id: hash(token), userId, purpose, expiresAt: new Date(Date.now() + TTL_MS) } });
    return token;
  }

  async find(token: string, purpose: ChallengePurpose): Promise<string> {
    const c = await this.prisma.mfaChallenge.findUnique({ where: { id: hash(token) } });
    if (!c || c.expiresAt < new Date() || c.purpose !== purpose) {
      throw new BadRequestException('Cette étape de connexion a expiré. Reconnectez-vous avec votre mot de passe.');
    }
    return c.userId;
  }

  async setPurpose(token: string, purpose: ChallengePurpose) {
    await this.prisma.mfaChallenge.update({ where: { id: hash(token) }, data: { purpose } });
  }

  async consume(token: string) {
    await this.prisma.mfaChallenge.deleteMany({ where: { id: hash(token) } });
  }
}
