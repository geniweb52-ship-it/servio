import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtAuth } from './jwt-auth.provider.js';
import { MfaChallengeService } from './mfa-challenge.service.js';
import { PlatformPolicy } from './policies.js';

@Module({
  controllers: [AuthController],
  providers: [AuthService, JwtAuth, MfaChallengeService, PlatformPolicy],
  exports: [AuthService],
})
export class AuthModule {}
