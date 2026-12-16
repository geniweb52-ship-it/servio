import { Body, Controller, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { z } from 'zod';
import type { AuthUser } from '../auth/auth.types.js';
import { RestaurantPolicy } from '../auth/policies.js';
import { OrdersService } from './orders.service.js';

/** Accepte aussi les majuscules qu'envoyaient d'anciennes versions du frontend. */
const lower = <const T extends readonly [string, ...string[]]>(values: T, message: string) =>
  z.string().transform((v) => v.toLowerCase()).pipe(z.enum(values, { message }));

const method = lower(['especes', 'wave', 'orange_money', 'carte'], 'Moyen de paiement invalide.');
const paymentSchema = z.object({
  method,
  cashReceived: z.number().int().min(0).max(100_000_000).optional(),
});

const createSchema = z.object({
  channel: z.enum(['table', 'comptoir', 'emporter', 'livraison'], { message: 'Mode de commande invalide.' }),
  tableId: z.string().max(40).optional(),
  customerName: z.string().trim().max(60).optional(),
  customerPhone: z.string().trim().max(30).optional(),
  deliveryAddress: z.string().trim().max(300).optional(),
  note: z.string().trim().max(300).optional(),
  items: z.array(z.object({
    dishId: z.string().min(1).max(40),
    quantity: z.number().int().min(1, 'Quantité invalide.').max(50, '50 portions maximum par plat.'),
    note: z.string().trim().max(200).optional(),
  })).min(1, 'La commande est vide.').max(50),
  /** Encaissement immédiat (vente au comptoir) : enregistré dans la même transaction que la commande. */
  payment: paymentSchema.optional(),
});

const statusSchema = z.object({
  status: lower(['nouvelle', 'preparation', 'prete', 'terminee', 'annulee'], 'Statut invalide.'),
});

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date attendue au format AAAA-MM-JJ.');
const listQuery = z.object({ from: day.optional(), to: day.optional() })
  .refine((q) => !q.from === !q.to, { message: 'Indiquez les deux dates (from et to).' });

const staff = (u: AuthUser) => ({ id: u.id, name: u.name, role: u.role, restaurantId: u.restaurantId! });

/** Commandes côté personnel : écrans Commandes, Caisse et Cuisine (étape 5). */
@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  /** Toute l'équipe (la cuisine compris) voit les commandes. */
  @Can(RestaurantPolicy, 'view')
  @Get()
  list(@CurrentUser() user: AuthUser, @Query({ schema: listQuery }) q: z.infer<typeof listQuery>) {
    return this.orders.list(user.restaurantId!, q.from && q.to ? { from: q.from, to: q.to } : undefined);
  }

  @Can(RestaurantPolicy, 'takeOrders')
  @Post()
  create(@CurrentUser() user: AuthUser, @Body({ schema: createSchema }) body: z.infer<typeof createSchema>) {
    const { payment, ...input } = body;
    return this.orders.create(user.restaurantId!, input, {
      userId: user.id, userName: user.name, cashierName: user.name, staff: true, paid: payment,
    });
  }

  /** Rôles autorisés selon l'étape : vérifiés dans le service (la cuisine peut accepter et marquer prête). */
  @Can(RestaurantPolicy, 'view')
  @Patch(':id/status')
  status(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body({ schema: statusSchema }) body: z.infer<typeof statusSchema>) {
    return this.orders.setStatus(staff(user), id, body.status);
  }

  @Can(RestaurantPolicy, 'takeOrders')
  @Post(':id/payment')
  @HttpCode(200)
  pay(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body({ schema: paymentSchema }) body: z.infer<typeof paymentSchema>) {
    return this.orders.pay(staff(user), id, body);
  }
}
