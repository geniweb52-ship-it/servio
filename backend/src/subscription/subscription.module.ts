import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { PlatformPolicy, RestaurantPolicy } from '../auth/policies.js';
import { RestaurantController } from '../restaurant/restaurant.controller.js';
import { SubscriptionController } from './subscription.controller.js';
import { SubscriptionGuard } from './subscription.guard.js';
import { AccountStateGuard } from '../auth/account-state.guard.js';
import { SubscriptionService } from './subscription.service.js';

/**
 * Gardes globaux sur l'état du compte, à importer APRÈS AuthenticationModule (request.user connu) :
 * lecture seule du mode support et mot de passe temporaire, puis abonnement.
 */
@Module({
  providers: [{ provide: APP_GUARD, useClass: AccountStateGuard }, { provide: APP_GUARD, useClass: SubscriptionGuard }],
})
export class SubscriptionGuardModule {}

@Module({
  controllers: [SubscriptionController, RestaurantController],
  providers: [SubscriptionService, RestaurantPolicy, PlatformPolicy],
  exports: [SubscriptionService],
})
export class SubscriptionModule {}
