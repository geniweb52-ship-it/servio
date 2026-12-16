import type { Subscription } from '../generated/prisma/client.js';

/** Pourquoi l'espace d'un restaurant est bloqué (null = accès normal). */
export type BlockedReason = 'essai_termine' | 'renouvellement' | 'suspendu' | 'resilie' | null;

/**
 * Règle unique d'accès : le restaurant travaille normalement tant que son essai ou sa période payée
 * n'est pas échue, et qu'il n'a pas été suspendu ou résilié par All-In-Tech.
 * Le paiement se fait hors de l'application ; c'est l'activation par le super-admin qui prolonge `renewsAt`.
 */
export function blockedReason(sub: Pick<Subscription, 'status' | 'renewsAt'> | null, now = new Date()): BlockedReason {
  if (!sub) return 'essai_termine';
  if (sub.status === 'suspendu') return 'suspendu';
  if (sub.status === 'resilie') return 'resilie';
  if (sub.renewsAt.getTime() > now.getTime()) return null;
  return sub.status === 'essai' ? 'essai_termine' : 'renouvellement';
}

/** Abonnement tel que l'API le renvoie au frontend, avec l'état d'accès calculé. */
export function withAccess<T extends Pick<Subscription, 'status' | 'renewsAt'>>(sub: T, now = new Date()) {
  const reason = blockedReason(sub, now);
  return { ...sub, active: reason === null, blockedReason: reason };
}
