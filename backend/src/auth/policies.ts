import { Policy } from '@nestjs/authorization';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AuthUser } from './auth.types.js';

/**
 * Droits dans un restaurant — miroir de src/lib/auth/roles.ts côté frontend :
 * - gérant : tout ; manager : opérationnel (stock, menu, tables si le gérant l'autorise) ;
 * - caissier / cuisine : lecture de ce dont leur écran a besoin.
 * Le rôle est relu en base à chaque requête (jamais depuis le jeton).
 */
@Policy()
export class RestaurantPolicy {
  constructor(private readonly prisma: PrismaService) {}

  /** Lire les données du restaurant (menu, tables, stock) : tout membre de l'équipe. */
  view(user: AuthUser | null) {
    return !!user?.restaurantId;
  }

  /** Paramètres du restaurant (nom, lien public, livraison…) : gérant uniquement. */
  manageSettings(user: AuthUser | null) {
    return user?.role === 'gerant' && !!user.restaurantId;
  }

  /** Équipe : ajouter, modifier, retirer des membres. Gérant uniquement. */
  manageTeam(user: AuthUser | null) {
    return user?.role === 'gerant' && !!user.restaurantId;
  }

  /** Abonnement : choisir / demander une offre. */
  manageSubscription(user: AuthUser | null) {
    return user?.role === 'gerant' && !!user.restaurantId;
  }

  /** Chiffres de vente : gérant et manager (le tableau de bord d'accueil les affiche aussi au manager). */
  viewReports(user: AuthUser | null) {
    return !!user?.restaurantId && (user.role === 'gerant' || user.role === 'manager');
  }

  /** Saisir une commande en caisse et encaisser : gérant, manager, caissier (pas la cuisine). */
  takeOrders(user: AuthUser | null) {
    return !!user?.restaurantId && (user.role === 'gerant' || user.role === 'manager' || user.role === 'caissier');
  }

  manageStock(user: AuthUser | null) {
    return !!user?.restaurantId && (user.role === 'gerant' || user.role === 'manager');
  }

  manageMenu(user: AuthUser | null) {
    return !!user?.restaurantId && (user.role === 'gerant' || user.role === 'manager');
  }

  /** Tables : gérant, ou manager si le gérant l'a autorisé dans les paramètres. */
  async manageTables(user: AuthUser | null) {
    if (!user?.restaurantId) return false;
    if (user.role === 'gerant') return true;
    if (user.role !== 'manager') return false;
    const r = await this.prisma.restaurant.findUnique({ where: { id: user.restaurantId }, select: { managerCanManageTables: true } });
    return !!r?.managerCanManageTables;
  }
}

/** Espace plateforme : équipe All-In-Tech uniquement. */
@Policy()
export class PlatformPolicy {
  administer(user: AuthUser | null) {
    return user?.role === 'super_admin';
  }
}
