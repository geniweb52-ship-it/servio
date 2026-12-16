import { Global, Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { AllExceptionsFilter } from './all-exceptions.filter.js';
import { AuditService } from './audit.service.js';
import { ClientErrorsController } from './client-errors.controller.js';
import { ErrorLogService } from './error-log.service.js';
import { LoginSecurityService } from './login-security.service.js';
import { PrismaMfaStore } from './prisma-mfa.store.js';

/** Sécurité et supervision : 2FA en base, verrouillage des connexions, audit, erreurs. */
@Global()
@Module({
  controllers: [ClientErrorsController],
  providers: [AuditService, ErrorLogService, LoginSecurityService, PrismaMfaStore, { provide: APP_FILTER, useClass: AllExceptionsFilter }],
  exports: [AuditService, ErrorLogService, LoginSecurityService],
})
export class PlatformModule {}
