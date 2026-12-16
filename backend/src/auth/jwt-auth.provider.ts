import { Injectable } from '@nestjs/common';
import { AuthenticationRegistry, JwtBearerProvider, type JwtClaims } from '@nestjs/authentication';
import { AuthService } from './auth.service.js';
import type { AuthUser } from './auth.types.js';

/** Authentifie `Authorization: Bearer <jwt>` et recharge l'utilisateur depuis la base. */
@Injectable()
export class JwtAuth extends JwtBearerProvider<AuthUser> {
  constructor(private readonly auth: AuthService, registry: AuthenticationRegistry) {
    super(); // vérifie les jetons signés avec l'option `accessToken` du module
    registry.registerProvider(this);
  }

  protected async validate(claims: JwtClaims) {
    // null → 401 : compte supprimé, désactivé, ou jeton antérieur à une déconnexion forcée.
    if (!claims.sub) return null;
    // un jeton sans date d'émission est traité comme le plus ancien possible
    const user = await this.auth.findActiveUser(claims.sub, claims.iat ?? 0);
    if (!user) return null;
    // Jeton de support (signé, donc infalsifiable) : le super-admin voit l'espace du restaurant.
    if (typeof claims.support === 'string') {
      const expiresAt = Number(claims.supportExp);
      if (user.role !== 'super_admin' || !(expiresAt > Date.now() / 1000)) return null;
      return this.auth.supportView(user, claims.support, expiresAt);
    }
    return user;
  }
}
