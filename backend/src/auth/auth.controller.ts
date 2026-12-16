import { BadRequestException, Body, Controller, Get, HttpCode, HttpException, HttpStatus, Post, UnauthorizedException } from '@nestjs/common';
import { Authenticate, AuthenticationError, CurrentUser, MfaService, Public, TokenService } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { Throttle } from '@nestjs/throttler';
import { z } from 'zod';
import {
  changePasswordSchema, loginSchema, mfaChallengeSchema, mfaConfirmSchema, mfaVerifySchema, registerSchema,
  type LoginInput, type RegisterInput,
} from './auth.schemas.js';
import { AuthService } from './auth.service.js';
import { AllowInactiveSubscription } from '../subscription/subscription.guard.js';
import { AllowPendingPasswordChange } from './account-state.guard.js';
import { toSessionUser, type AuthUser } from './auth.types.js';
import { MfaChallengeService } from './mfa-challenge.service.js';
import { PlatformPolicy } from './policies.js';
import { AuditService } from '../platform/audit.service.js';
import { LOCK_MINUTES, LoginSecurityService } from '../platform/login-security.service.js';

/** 10 tentatives par minute et par IP sur la connexion, l'inscription et la double authentification. */
const AUTH_THROTTLE = { default: { limit: 10, ttl: 60_000 } };

@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly tokens: TokenService,
    private readonly mfa: MfaService,
    private readonly challenges: MfaChallengeService,
    private readonly security: LoginSecurityService,
    private readonly audit: AuditService,
  ) {}

  /** Inscription : crée le restaurant + le gérant + l'essai, et connecte directement. */
  @Public()
  @Throttle(AUTH_THROTTLE)
  @Post('register')
  async register(@Body({ schema: registerSchema }) body: RegisterInput) {
    const user = await this.auth.register(body);
    return this.session(user);
  }

  /**
   * Connexion. Pour le personnel des restaurants : jeton directement.
   * Pour le super-admin : `{ mfa: 'setup' | 'verify', challenge }`, puis /auth/mfa/* (double authentification obligatoire).
   */
  @Public()
  @Throttle(AUTH_THROTTLE)
  @Post('login')
  @HttpCode(200)
  async login(@Body({ schema: loginSchema }) body: LoginInput) {
    if (await this.security.isLocked(body.email)) {
      await this.security.record(body.email, false, 'verrouille');
      throw new HttpException(
        { statusCode: 429, errorCode: 'login_locked', message: `Trop de tentatives. Pour votre sécurité, réessayez dans ${LOCK_MINUTES} minutes.` },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    const user = await this.auth.verifyCredentials(body);
    if (!user) {
      await this.security.record(body.email, false, 'mauvais_identifiants');
      // Même réponse pour un e-mail inconnu et un mauvais mot de passe.
      throw new UnauthorizedException('E-mail ou mot de passe incorrect.');
    }
    if (user.role === 'super_admin') {
      const enrolled = await this.mfa.isEnrolled(user.id);
      const purpose = enrolled ? 'verify' : 'setup';
      return { mfa: purpose, challenge: await this.challenges.create(user.id, purpose) };
    }
    await this.security.record(body.email, true, 'ok', user.id);
    return this.session(user);
  }

  /** Première connexion du super-admin : secret à scanner dans l'application d'authentification. */
  @Public()
  @Throttle(AUTH_THROTTLE)
  @Post('mfa/setup')
  @HttpCode(200)
  async mfaSetup(@Body({ schema: mfaChallengeSchema }) body: z.infer<typeof mfaChallengeSchema>) {
    const userId = await this.challenges.find(body.challenge, 'setup');
    const user = await this.auth.findActiveUser(userId);
    if (!user) throw new UnauthorizedException('Compte introuvable.');
    const { secret, uri } = await this.mfa.enroll(userId, user.email);
    return { secret, uri };
  }

  /** Active l'authentificateur après un premier code correct ; renvoie les codes de secours (affichés une seule fois). */
  @Public()
  @Throttle(AUTH_THROTTLE)
  @Post('mfa/confirm')
  @HttpCode(200)
  async mfaConfirm(@Body({ schema: mfaConfirmSchema }) body: z.infer<typeof mfaConfirmSchema>) {
    const userId = await this.challenges.find(body.challenge, 'setup');
    if (!(await this.mfa.confirm(userId, body.code))) {
      throw new BadRequestException("Code incorrect. Vérifiez l'heure de votre téléphone et saisissez le code affiché.");
    }
    const recoveryCodes = await this.mfa.generateRecoveryCodes(userId);
    await this.challenges.setPurpose(body.challenge, 'verify');
    const user = await this.auth.findActiveUser(userId);
    if (user) await this.audit.log(user, { action: 'auth.mfa_enabled', summary: 'Double authentification activée', targetType: 'user', targetId: userId });
    return { recoveryCodes };
  }

  /** Étape 2 de la connexion du super-admin : code à 6 chiffres (ou code de secours) → jeton. */
  @Public()
  @Throttle(AUTH_THROTTLE)
  @Post('mfa/verify')
  @HttpCode(200)
  async mfaVerify(@Body({ schema: mfaVerifySchema }) body: z.infer<typeof mfaVerifySchema>) {
    const userId = await this.challenges.find(body.challenge, 'verify');
    const user = await this.auth.findActiveUser(userId);
    // Sans authentificateur confirmé, issue() n'exigerait aucun code : on refuse.
    if (!user || !(await this.mfa.isEnrolled(userId))) throw new UnauthorizedException('Reconnectez-vous avec votre mot de passe.');
    try {
      const { accessToken } = await this.tokens.issue(userId, {
        method: 'password',
        secondFactor: body.code ? { code: body.code } : { recoveryCode: body.recoveryCode },
      });
      await this.challenges.consume(body.challenge);
      await this.security.record(user.email, true, 'ok', userId);
      if (body.recoveryCode) {
        await this.audit.log(user, { action: 'auth.recovery_code_used', summary: 'Connexion avec un code de secours', targetType: 'user', targetId: userId });
      }
      return { accessToken, user: toSessionUser(user) };
    } catch (e) {
      if (!(e instanceof AuthenticationError)) throw e;
      await this.security.record(user.email, false, 'code_2fa_incorrect', userId);
      throw new UnauthorizedException('Code incorrect ou déjà utilisé. Attendez le code suivant et réessayez.');
    }
  }

  /** Toujours accessible : le frontend y lit si l'abonnement est actif ou bloqué. */
  @AllowInactiveSubscription()
  @AllowPendingPasswordChange()
  @Can.Anyone()
  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return this.auth.me(user);
  }

  /** Changer son mot de passe (obligatoire après un mot de passe temporaire). Déconnecte les autres appareils. */
  @AllowInactiveSubscription()
  @AllowPendingPasswordChange()
  @Can.Anyone()
  @Throttle(AUTH_THROTTLE)
  @Post('password')
  @HttpCode(200)
  async changePassword(@CurrentUser() user: AuthUser, @Body({ schema: changePasswordSchema }) body: z.infer<typeof changePasswordSchema>) {
    const change = () => this.auth.changePassword(user.id, body.currentPassword, body.newPassword);
    let accessToken: string;
    if (user.role === 'super_admin') {
      // Le super-admin confirme avec son code : le changement n'a lieu qu'une fois le code vérifié,
      // et le nouveau jeton porte la double authentification.
      if (!body.code) throw new BadRequestException('Saisissez le code de votre application d’authentification.');
      try {
        ({ accessToken } = await this.tokens.issue(user.id, { method: 'password', secondFactor: { code: body.code }, beforeIssue: change }));
      } catch (e) {
        if (e instanceof AuthenticationError) throw new BadRequestException('Code incorrect ou déjà utilisé. Attendez le code suivant.');
        throw e;
      }
    } else {
      await change();
      ({ accessToken } = await this.tokens.issue(user.id, { method: 'password' }));
    }
    await this.audit.log(user, { action: 'auth.password_changed', summary: 'Mot de passe modifié', targetType: 'user', targetId: user.id, restaurantId: user.restaurantId });
    const fresh = await this.auth.findActiveUser(user.id);
    return { accessToken, user: toSessionUser(fresh!) };
  }

  /** État de la double authentification du super-admin connecté. */
  @Can(PlatformPolicy, 'administer')
  @Get('mfa/status')
  async mfaStatus(@CurrentUser() user: AuthUser) {
    return { enabled: await this.mfa.isEnrolled(user.id), recoveryCodesLeft: await this.mfa.remainingRecoveryCodes(user.id) };
  }

  /** Nouveaux codes de secours (les anciens ne marchent plus). */
  @Authenticate({ mfa: true })
  @Can(PlatformPolicy, 'administer')
  @Post('mfa/recovery-codes')
  @HttpCode(200)
  async newRecoveryCodes(@CurrentUser() user: AuthUser) {
    const recoveryCodes = await this.mfa.generateRecoveryCodes(user.id);
    await this.audit.log(user, { action: 'auth.recovery_codes', summary: 'Nouveaux codes de secours générés', targetType: 'user', targetId: user.id });
    return { recoveryCodes };
  }

  private async session(user: AuthUser) {
    const { accessToken } = await this.tokens.issue(user.id, { method: 'password' });
    return { accessToken, user: toSessionUser(user) };
  }
}
