import { Body, Controller, Get, Patch } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { z } from 'zod';
import type { AuthUser } from '../auth/auth.types.js';
import { slugify } from '../auth/auth.service.js';
import { RestaurantPolicy } from '../auth/policies.js';
import { conflict, isUniqueViolation } from '../common/serialize.js';
import { PrismaService } from '../prisma/prisma.service.js';

const fcfa = z.number().int().min(0).max(10_000_000);

/** Champs modifiables par le gérant (le reste — abonnement, numéros de commande — n'est jamais modifiable ici). */
const updateSchema = z
  .object({
    name: z.string().trim().min(2, 'Le nom du restaurant est obligatoire.').max(80),
    slug: z.string().trim().max(60),
    type: z.string().trim().max(40),
    tagline: z.string().trim().max(160),
    phone: z.string().trim().max(30),
    address: z.string().trim().max(200),
    city: z.string().trim().max(60),
    logoColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Couleur invalide.'),
    openingHours: z.string().trim().max(200),
    isOpen: z.boolean(),
    acceptsTakeaway: z.boolean(),
    acceptsDelivery: z.boolean(),
    deliveryFee: fcfa,
    minDeliveryOrder: fcfa,
    managerCanManageTables: z.boolean(),
    lateAfterMinutes: z.number().int().min(1).max(240),
  })
  .partial();

const publicFields = { omit: { nextOrderNumber: true } } as const;

@Controller('restaurant')
export class RestaurantController {
  constructor(private readonly prisma: PrismaService) {}

  @Can(RestaurantPolicy, 'view')
  @Get()
  current(@CurrentUser() user: AuthUser) {
    return this.prisma.restaurant.findUniqueOrThrow({ where: { id: user.restaurantId! }, ...publicFields });
  }

  /** Paramètres du restaurant. Le lien public (slug) doit rester unique. */
  @Can(RestaurantPolicy, 'manageSettings')
  @Patch()
  async update(@CurrentUser() user: AuthUser, @Body({ schema: updateSchema }) body: z.infer<typeof updateSchema>) {
    const data = { ...body, ...(body.slug !== undefined ? { slug: slugify(body.slug || body.name || '') } : {}) };
    try {
      return await this.prisma.restaurant.update({ where: { id: user.restaurantId! }, data, ...publicFields });
    } catch (e) {
      if (isUniqueViolation(e)) throw conflict('Ce lien public est déjà utilisé par un autre restaurant. Choisissez-en un autre.');
      throw e;
    }
  }
}
