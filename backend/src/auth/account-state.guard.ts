import { CanActivate, ExecutionContext, ForbiddenException, Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AuthUser } from './auth.types.js';

const ALLOW_PENDING_PASSWORD = 'servio:allowPendingPasswordChange';

/** Route accessible avec un mot de passe temporaire (profil, changement de mot de passe). */
export const AllowPendingPasswordChange = () => SetMetadata(ALLOW_PENDING_PASSWORD, true);

const READ_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Garde global, après l'authentification :
 * - mode support d'All-In-Tech : lecture seule, toute modification est refusée ;
 * - mot de passe temporaire : il faut le changer avant de faire quoi que ce soit d'autre.
 */
@Injectable()
export class AccountStateGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    if (context.getType() !== 'http') return true;
    const req = context.switchToHttp().getRequest<{ user?: AuthUser | null; method: string }>();
    const user = req.user;
    if (!user) return true;
    if (user.support && !READ_METHODS.has(req.method)) {
      throw new ForbiddenException({ statusCode: 403, errorCode: 'support_read_only', message: 'Mode support : consultation uniquement, aucune modification possible.' });
    }
    if (user.mustChangePassword && !this.reflector.getAllAndOverride<boolean>(ALLOW_PENDING_PASSWORD, [context.getHandler(), context.getClass()])) {
      throw new ForbiddenException({ statusCode: 403, errorCode: 'password_change_required', message: 'Choisissez un nouveau mot de passe pour continuer.' });
    }
    return true;
  }
}
