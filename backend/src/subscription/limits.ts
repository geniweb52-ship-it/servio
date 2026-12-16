import type { PrismaService } from '../prisma/prisma.service.js';

/**
 * Limites de l'offre payée (null = illimité). Pendant l'essai (aucune offre), pas de limite :
 * le restaurant découvre tout, la limite s'applique une fois l'offre choisie et activée.
 */
export async function planLimits(prisma: PrismaService, restaurantId: string) {
  const sub = await prisma.subscription.findUnique({ where: { restaurantId }, select: { plan: true } });
  return { users: sub?.plan?.maxUsers ?? null, tables: sub?.plan?.maxTables ?? null, dishes: sub?.plan?.maxDishes ?? null };
}
