import { ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';

/**
 * Prisma renvoie les quantités décimales comme `Decimal` (sérialisées en texte « 1.400 »).
 * Le frontend attend des nombres : on convertit à la sortie de l'API.
 */
export const num = (d: Prisma.Decimal | number | null | undefined): number => (d == null ? 0 : Number(d.toString()));

export function stockItemOut<T extends { quantity: Prisma.Decimal; alertThreshold: Prisma.Decimal }>(s: T) {
  return { ...s, quantity: num(s.quantity), alertThreshold: num(s.alertThreshold) };
}

export function movementOut<T extends { quantity: Prisma.Decimal }>(m: T) {
  return { ...m, quantity: num(m.quantity) };
}

export function dishOut<T extends { recipe: { stockItemId: string; quantity: Prisma.Decimal }[] }>(d: T) {
  return { ...d, recipe: d.recipe.map((r) => ({ stockItemId: r.stockItemId, quantity: num(r.quantity) })) };
}

export function isUniqueViolation(e: unknown): boolean {
  return e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002';
}

export function isNotFound(e: unknown): boolean {
  return e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2025';
}

/** Élément d'un autre restaurant ou inexistant : même réponse (404), pour ne rien révéler. */
export const notFound = (what = 'Élément') => new NotFoundException(`${what} introuvable.`);
export const conflict = (msg: string) => new ConflictException(msg);
export const limitReached = (what: string, max: number) =>
  new ForbiddenException(`Votre offre permet ${max} ${what} au maximum. Passez à une offre supérieure pour en ajouter.`);
