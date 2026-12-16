import { Injectable, Logger } from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import type { AuthUser } from '../auth/auth.types.js';
import { requestMeta } from '../common/request-context.js';
import { PrismaService } from '../prisma/prisma.service.js';

export interface AuditEntry {
  /** Ex. « restaurant.activate », « user.reset_password ». */
  action: string;
  /** Phrase lisible : « Paiement validé : Pro mensuel (Wave) ». */
  summary: string;
  targetType?: 'restaurant' | 'user' | 'invoice' | 'plan' | 'error';
  targetId?: string;
  restaurantId?: string | null;
  details?: Prisma.InputJsonValue;
}

/** Journal des actions sensibles. N'empêche jamais l'action de réussir si l'écriture échoue. */
@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);
  constructor(private readonly prisma: PrismaService) {}

  async log(actor: Pick<AuthUser, 'id' | 'name' | 'role'> | null, entry: AuditEntry) {
    try {
      await this.prisma.auditLog.create({
        data: {
          actorId: actor?.id ?? null,
          actorName: actor?.name ?? 'Système',
          actorRole: actor?.role ?? null,
          action: entry.action,
          summary: entry.summary,
          targetType: entry.targetType ?? null,
          targetId: entry.targetId ?? null,
          restaurantId: entry.restaurantId ?? null,
          details: entry.details,
          ip: requestMeta()?.ip ?? null,
        },
      });
    } catch (e) {
      this.logger.error(`Journal d'audit indisponible (${entry.action}) : ${(e as Error).message}`);
    }
  }
}
