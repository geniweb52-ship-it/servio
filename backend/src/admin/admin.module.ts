import { Module } from '@nestjs/common';
import { PlatformPolicy } from '../auth/policies.js';
import { SubscriptionModule } from '../subscription/subscription.module.js';
import { AdminAccountsController } from './admin-accounts.controller.js';
import { AdminBillingController, PlansController } from './admin-billing.controller.js';
import { AdminMonitoringController } from './admin-monitoring.controller.js';
import { AdminRestaurantsController } from './admin-restaurants.controller.js';

/** Espace All-In-Tech (super-admin, double authentification obligatoire). */
@Module({
  imports: [SubscriptionModule],
  controllers: [AdminMonitoringController, AdminRestaurantsController, AdminAccountsController, AdminBillingController, PlansController],
  providers: [PlatformPolicy],
})
export class AdminModule {}
