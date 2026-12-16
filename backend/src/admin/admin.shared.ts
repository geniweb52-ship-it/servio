import { applyDecorators } from '@nestjs/common';
import { Authenticate } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { z } from 'zod';
import { PlatformPolicy } from '../auth/policies.js';
import type { Subscription } from '../generated/prisma/client.js';
import { blockedReason } from '../subscription/subscription.access.js';
export { temporaryPassword } from '../common/temporary-password.js';

/**
 * Espace All-In-Tech : super-admin uniquement, ET jeton obtenu avec la double authentification.
 * Un jeton de super-admin sans second facteur (ou un jeton de support) est refusé.
 */
export const AdminOnly = () => applyDecorators(Authenticate({ mfa: true }), Can(PlatformPolicy, 'administer'));

export const PAGE_SIZE = 50;
export const pageSchema = z.coerce.number().int().min(1).max(10_000).default(1);

/** État d'un restaurant, tel que l'affiche l'espace All-In-Tech. */
export type RestaurantState = 'essai' | 'essai_termine' | 'actif' | 'echu' | 'suspendu' | 'archive';
export const RESTAURANT_STATES = ['essai', 'essai_termine', 'actif', 'echu', 'suspendu', 'archive'] as const;

export function restaurantState(r: { archivedAt: Date | null }, sub: Pick<Subscription, 'status' | 'renewsAt'> | null): RestaurantState {
  if (r.archivedAt) return 'archive';
  switch (blockedReason(sub)) {
    case null: return sub!.status === 'essai' ? 'essai' : 'actif';
    case 'essai_termine': return 'essai_termine';
    case 'renouvellement': return 'echu';
    default: return 'suspendu';
  }
}


export const METHOD_LABEL: Record<string, string> = { especes: 'Espèces', wave: 'Wave', orange_money: 'Orange Money', carte: 'Carte' };
