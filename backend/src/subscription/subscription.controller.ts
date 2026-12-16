import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { z } from 'zod';
import type { AuthUser } from '../auth/auth.types.js';
import { RestaurantPolicy } from '../auth/policies.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { AllowInactiveSubscription } from './subscription.guard.js';
import { SubscriptionService } from './subscription.service.js';

const requestSchema = z.object({
  planId: z.enum(['essentiel', 'pro', 'business'], { message: 'Offre inconnue.' }),
  cycle: z.enum(['mensuel', 'annuel']).default('mensuel'),
});

@Controller('subscription')
export class SubscriptionController {
  constructor(private readonly subscriptions: SubscriptionService, private readonly prisma: PrismaService) {}

  /**
   * Paiements enregistrés par All-In-Tech pour ce restaurant (hors docs/backend.md), les plus récents d'abord.
   * Visible même compte bloqué : le gérant voit ce qu'il a déjà réglé.
   */
  @AllowInactiveSubscription()
  @Can(RestaurantPolicy, 'manageSubscription')
  @Get('invoices')
  async invoices(@CurrentUser() user: AuthUser) {
    const rows = await this.prisma.invoice.findMany({
      where: { restaurantId: user.restaurantId! },
      orderBy: { issuedAt: 'desc' },
      take: 100,
      select: { id: true, number: true, planId: true, amount: true, status: true, method: true, issuedAt: true, paidAt: true, cancelledAt: true, cancelReason: true },
    });
    return rows.map((r) => Object.fromEntries(Object.entries(r).filter(([, v]) => v !== null)));
  }

  /** Le gérant choisit son offre (possible aussi quand l'essai est terminé). */
  @AllowInactiveSubscription()
  @Can(RestaurantPolicy, 'manageSubscription')
  @Post('request')
  @HttpCode(200)
  request(@CurrentUser() user: AuthUser, @Body({ schema: requestSchema }) body: z.infer<typeof requestSchema>) {
    return this.subscriptions.request(user.restaurantId!, body.planId, body.cycle);
  }
}
