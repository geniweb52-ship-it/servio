import { createHash } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { isUniqueViolation } from '../common/serialize.js';

export interface ErrorReport {
  source: 'api' | 'web';
  status?: number;
  method?: string;
  path?: string;
  message: string;
  stack?: string;
  userId?: string | null;
  restaurantId?: string | null;
  requestId?: string;
  userAgent?: string;
}

/**
 * Erreurs regroupées : la même erreur (source, route, message) incrémente un compteur
 * au lieu de remplir la base. Une erreur « résolue » qui revient est rouverte.
 */
@Injectable()
export class ErrorLogService {
  private readonly logger = new Logger(ErrorLogService.name);
  constructor(private readonly prisma: PrismaService) {}

  async record(r: ErrorReport) {
    const message = (r.message || 'Erreur inconnue').slice(0, 1000);
    const firstLine = message.split('\n')[0];
    const fingerprint = createHash('sha256').update([r.source, r.status ?? '', r.method ?? '', r.path ?? '', firstLine].join('|')).digest('hex').slice(0, 40);
    const last = {
      stack: r.stack?.slice(0, 8000) ?? null,
      lastUserId: r.userId ?? null,
      lastRestaurantId: r.restaurantId ?? null,
      lastRequestId: r.requestId ?? null,
      userAgent: r.userAgent?.slice(0, 300) ?? null,
    };
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        await this.prisma.errorLog.upsert({
          where: { fingerprint },
          create: { fingerprint, source: r.source, status: r.status ?? null, method: r.method ?? null, path: r.path?.slice(0, 300) ?? null, message, ...last },
          update: { ...last, count: { increment: 1 }, lastAt: new Date(), resolvedAt: null, resolvedBy: null },
        });
        return;
      } catch (e) {
        // Deux premières occurrences simultanées : la seconde repasse par la mise à jour.
        if (isUniqueViolation(e) && attempt === 0) continue;
        this.logger.error(`Impossible d'enregistrer l'erreur : ${(e as Error).message}`);
        return;
      }
    }
  }
}
