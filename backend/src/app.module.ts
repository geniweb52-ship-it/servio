import { Module, type MiddlewareConsumer, type NestModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { AuthenticationModule } from '@nestjs/authentication';
import { AuthorizationModule } from '@nestjs/authorization';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AuthModule } from './auth/auth.module.js';
import { validateEnv, type Env } from './config/env.js';
import { HealthController } from './health/health.controller.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { BackOfficeModule } from './restaurant/back-office.module.js';
import { OrdersModule } from './orders/orders.module.js';
import { PlatformModule } from './platform/platform.module.js';
import { AdminModule } from './admin/admin.module.js';
import { RealtimeModule } from './realtime/realtime.module.js';
import { RequestContextMiddleware } from './common/request-context.js';
import { SubscriptionGuardModule, SubscriptionModule } from './subscription/subscription.module.js';

/** Limite globale : 120 requêtes par minute (par utilisateur connecté, sinon par IP). */
@Module({
  imports: [
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: 120 }],
      getTracker: (req) => (req.user ? `user:${(req.user as { id: string }).id}` : `ip:${req.ip}`),
    }),
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
class RateLimitModule {}

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, cache: true, validate: validateEnv }),
    // Ordre important : les gardes globaux s'exécutent dans l'ordre des modules.
    // 1. authentification (qui est connecté ?) → 2. autorisation (a-t-il le droit ?)
    // → 3. abonnement (le restaurant a-t-il payé ?) → 4. limitation de débit.
    AuthenticationModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        accessToken: { key: config.get('JWT_SECRET', { infer: true }), ttl: config.get('JWT_TTL', { infer: true }) },
        refreshToken: false,
        // Double authentification (obligatoire pour le super-admin) : secrets chiffrés en base.
        mfa: { encryption: { keys: [config.get('MFA_ENCRYPTION_KEY', { infer: true })] }, issuer: 'SERVIO' },
      }),
    }),
    AuthorizationModule.forRoot(),
    SubscriptionGuardModule,
    RateLimitModule,
    PrismaModule,
    PlatformModule,
    RealtimeModule,
    AuthModule,
    SubscriptionModule,
    BackOfficeModule,
    OrdersModule,
    AdminModule,
  ],
  controllers: [HealthController],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestContextMiddleware).forRoutes('*path');
  }
}
