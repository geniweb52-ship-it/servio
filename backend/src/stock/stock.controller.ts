import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { z } from 'zod';
import type { AuthUser } from '../auth/auth.types.js';
import { RestaurantPolicy } from '../auth/policies.js';
import { StockService } from './stock.service.js';

const qty = z.number().finite().min(0).max(1_000_000);

const itemSchema = z.object({
  name: z.string().trim().min(1, "Indiquez le nom de l'article.").max(80),
  unit: z.string().trim().min(1, "Indiquez l'unité.").max(20),
  category: z.string().trim().max(40).default(''),
  quantity: qty.default(0),
  alertThreshold: qty.default(0),
  unitCost: z.number().int().min(0).max(10_000_000).default(0),
});
const updateSchema = itemSchema.omit({ quantity: true }).partial();

const movementSchema = z.object({
  // Accepte aussi l'ancien format en majuscules envoyé par d'anciennes versions du frontend.
  type: z.string().transform((t) => t.toLowerCase()).pipe(z.enum(['entree', 'sortie', 'ajustement'], { message: 'Type de mouvement invalide.' })),
  quantity: z.number().finite().min(-1_000_000).max(1_000_000),
  reason: z.string().trim().max(200).optional(),
});

const movementsQuery = z.object({
  stockItemId: z.string().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

@Controller()
export class StockController {
  constructor(private readonly stock: StockService) {}

  @Can(RestaurantPolicy, 'view')
  @Get('stock-items')
  list(@CurrentUser() user: AuthUser) {
    return this.stock.list(user.restaurantId!);
  }

  @Can(RestaurantPolicy, 'manageStock')
  @Post('stock-items')
  create(@CurrentUser() user: AuthUser, @Body({ schema: itemSchema }) body: z.infer<typeof itemSchema>) {
    return this.stock.create(user, body);
  }

  @Can(RestaurantPolicy, 'manageStock')
  @Patch('stock-items/:id')
  update(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body({ schema: updateSchema }) body: z.infer<typeof updateSchema>) {
    return this.stock.update(user.restaurantId!, id, body);
  }

  @Can(RestaurantPolicy, 'manageStock')
  @Delete('stock-items/:id')
  @HttpCode(204)
  async remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    await this.stock.remove(user.restaurantId!, id);
  }

  @Can(RestaurantPolicy, 'manageStock')
  @Post('stock-items/:id/movements')
  move(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body({ schema: movementSchema }) body: z.infer<typeof movementSchema>) {
    return this.stock.move(user, id, body.type, body.quantity, body.reason);
  }

  @Can(RestaurantPolicy, 'manageStock')
  @Get('stock-movements')
  movements(@CurrentUser() user: AuthUser, @Query({ schema: movementsQuery }) q: z.infer<typeof movementsQuery>) {
    return this.stock.movements(user.restaurantId!, q);
  }
}
