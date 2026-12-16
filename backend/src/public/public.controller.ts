import { Body, ConflictException, Controller, ForbiddenException, Get, Param, Post, Query } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { Throttle } from '@nestjs/throttler';
import { z } from 'zod';
import { notFound } from '../common/serialize.js';
import { capacity, OrdersService } from '../orders/orders.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { blockedReason } from '../subscription/subscription.access.js';

/** Infos du restaurant visibles par le public (jamais : abonnement, réglages internes, compteurs). */
const publicRestaurant = {
  id: true, name: true, slug: true, tagline: true, phone: true, address: true, city: true, logoColor: true,
  isOpen: true, openingHours: true, acceptsTakeaway: true, acceptsDelivery: true, deliveryFee: true, minDeliveryOrder: true,
} as const;

/** Au-delà, on affiche « 20 » : pas besoin de révéler le stock exact au public. */
const MAX_SHOWN = 20;

const orderSchema = z.object({
  channel: z.enum(['table', 'emporter', 'livraison'], { message: 'Mode de commande invalide.' }),
  tableId: z.string().max(40).optional(),
  customerName: z.string().trim().max(60).optional(),
  customerPhone: z.string().trim().max(30).optional(),
  deliveryAddress: z.string().trim().max(300).optional(),
  note: z.string().trim().max(300).optional(),
  paymentMethod: z.enum(['especes', 'wave', 'orange_money', 'carte']).optional(),
  items: z.array(z.object({
    dishId: z.string().min(1).max(40),
    quantity: z.number().int().min(1, 'Quantité invalide.').max(50, '50 portions maximum par plat.'),
    note: z.string().trim().max(200).optional(),
  })).min(1, 'Votre panier est vide.').max(50),
}).superRefine((o, ctx) => {
  if (o.channel === 'table' && !o.tableId) ctx.addIssue({ code: 'custom', message: 'Table manquante.', path: ['tableId'] });
  if (o.channel !== 'table') {
    if (!o.customerName) ctx.addIssue({ code: 'custom', message: 'Indiquez votre nom.', path: ['customerName'] });
    if ((o.customerPhone ?? '').replace(/\D/g, '').length < 9) ctx.addIssue({ code: 'custom', message: 'Numéro de téléphone incomplet.', path: ['customerPhone'] });
  }
});

/** Mini-site et QR code : routes sans compte (docs/backend.md, « Routes publiques »). */
@Public()
@Controller('public')
export class PublicController {
  constructor(private readonly prisma: PrismaService, private readonly orders: OrdersService) {}

  /** Restaurant joignable seulement si son abonnement est actif (essai en cours ou payé). */
  private async restaurant(slug: string) {
    const r = await this.prisma.restaurant.findUnique({ where: { slug }, select: { ...publicRestaurant, subscription: { select: { status: true, renewsAt: true } } } });
    if (!r) throw notFound('Restaurant');
    const { subscription, ...rest } = r;
    if (blockedReason(subscription)) throw new ForbiddenException("Ce restaurant ne prend pas de commandes en ligne pour le moment.");
    return rest;
  }

  /**
   * Menu public : plats actifs avec `available` et `maxQty` calculés côté serveur.
   * `?table=<id>` : vérifie la table scannée et la renvoie dans `tables` (seule celle-ci, jamais la liste).
   */
  @Get(':slug/menu')
  async menu(@Param('slug') slug: string, @Query('table') tableId?: string) {
    const restaurant = await this.restaurant(slug);
    const [categories, dishes, table] = await Promise.all([
      this.prisma.menuCategory.findMany({ where: { restaurantId: restaurant.id }, orderBy: { position: 'asc' }, select: { id: true, name: true, position: true } }),
      this.prisma.dish.findMany({
        where: { restaurantId: restaurant.id, active: true },
        orderBy: { name: 'asc' },
        select: {
          id: true, name: true, description: true, price: true, categoryId: true, image: true, active: true, popular: true,
          recipe: { select: { quantity: true, stockItem: { select: { quantity: true } } } },
        },
      }),
      tableId ? this.prisma.diningTable.findFirst({ where: { id: tableId, restaurantId: restaurant.id }, select: { id: true, name: true, zone: true, seats: true } }) : null,
    ]);
    return {
      restaurant,
      categories,
      tables: table ? [table] : [],
      dishes: dishes.map(({ recipe, image, ...d }) => {
        const cap = capacity(recipe);
        return { ...d, ...(image ? { image } : {}), available: cap === null || cap > 0, maxQty: cap === null ? null : Math.min(cap, MAX_SHOWN) };
      }),
    };
  }

  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post(':slug/orders')
  async order(@Param('slug') slug: string, @Body({ schema: orderSchema }) body: z.infer<typeof orderSchema>) {
    const restaurant = await this.restaurant(slug);
    if (!restaurant.isOpen) throw new ConflictException('Le restaurant est fermé pour le moment : il ne prend pas de commandes.');
    return this.orders.create(restaurant.id, body);
  }

  /** Suivi d'une commande par le client (identifiant imprévisible reçu à la commande). */
  @Get('orders/:id')
  track(@Param('id') id: string) {
    return this.orders.track(id);
  }
}
