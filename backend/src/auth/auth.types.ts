import type { Role } from '../generated/prisma/client.js';

/** Mode support d'All-In-Tech : un super-admin consulte l'espace d'un restaurant, en lecture seule. */
export interface SupportView {
  adminId: string;
  adminName: string;
  /** Fin de la session support (epoch en secondes). */
  expiresAt: number;
}

/**
 * Utilisateur connecté, tel que le voit le reste de l'API (jamais de hash de mot de passe).
 * Chargé à CHAQUE requête depuis la base : un compte désactivé ou un rôle modifié s'applique aussitôt.
 */
export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  /** null uniquement pour le super-admin All-In-Tech. */
  restaurantId: string | null;
  restaurantName: string | null;
  /** Mot de passe temporaire : seules /auth/me et /auth/password répondent tant qu'il n'est pas changé. */
  mustChangePassword: boolean;
  /** Renseigné en mode support (lecture seule) ; null sinon. */
  support: SupportView | null;
}

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: AuthUser;
    // Pas de jetons de rafraîchissement : le frontend ne gère qu'un jeton d'accès.
    refreshTokens: false;
  }
}

/** Forme attendue par le frontend (SessionUser dans src/lib/auth/session.ts). */
export function toSessionUser(u: AuthUser) {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    ...(u.restaurantId ? { restaurantId: u.restaurantId, restaurantName: u.restaurantName ?? undefined } : {}),
    ...(u.mustChangePassword ? { mustChangePassword: true } : {}),
    ...(u.support ? { support: { adminName: u.support.adminName, expiresAt: new Date(u.support.expiresAt * 1000).toISOString() } } : {}),
  };
}
