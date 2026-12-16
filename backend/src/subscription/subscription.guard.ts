import { CanActivate, ExecutionContext, HttpException, HttpStatus, Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AuthUser } from '../auth/auth.types.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { blockedReason } from './subscription.access.js';

const ALLOW_INACTIVE = 'servio:allowInactiveSubscription';

/**
 * Route accessible même quand l'abonnement est échu (profil, demande d'offre) :
 * le gérant doit pouvoir voir pourquoi il est bloqué et demander à payer.
 */
export const AllowInactiveSubscription = () => SetMetadata(ALLOW_INACTIVE, true);

/**
 * Garde global, après l'authentification : bloque l'espace d'un restaurant dont l'essai
 * ou la période payée est terminée (402 Payment Required). Les données ne sont jamais supprimées.
 * Sans effet sur les routes publiques et sur le super-admin.
 */
@Injectable()
export class SubscriptionGuard implements CanActivate {
  constructor(private readonly reflector: Reflector, private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (context.getType() !== 'http') return true;
    const user = context.switchToHttp().getRequest<{ user?: AuthUser | null }>().user;
    // Le mode support (lecture seule) voit l'espace même bloqué, pour aider le restaurant.
    if (!user?.restaurantId || user.role === 'super_admin' || user.support) return true;
    if (this.reflector.getAllAndOverride<boolean>(ALLOW_INACTIVE, [context.getHandler(), context.getClass()])) return true;

    const sub = await this.prisma.subscription.findUnique({
      where: { restaurantId: user.restaurantId },
      select: { status: true, renewsAt: true },
    });
    const reason = blockedReason(sub);
    if (!reason) return true;
    throw new HttpException(
      {
        statusCode: HttpStatus.PAYMENT_REQUIRED,
        errorCode: 'subscription_inactive',
        reason,
        message:
          reason === 'essai_termine'
            ? "Votre essai gratuit est terminé. Choisissez une offre et réglez auprès d'All-In-Tech pour continuer."
            : reason === 'renouvellement'
              ? "Votre abonnement est arrivé à échéance. Réglez le renouvellement auprès d'All-In-Tech pour continuer."
              : "L'accès à votre restaurant est suspendu. Contactez All-In-Tech.",
      },
      HttpStatus.PAYMENT_REQUIRED,
    );
  }
}
