import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { z } from 'zod';
import type { AuthUser } from '../auth/auth.types.js';
import { RestaurantPolicy } from '../auth/policies.js';
import { MenuService } from './menu.service.js';

const categorySchema = z.object({
  name: z.string().trim().min(1, 'Indiquez le nom de la catégorie.').max(40),
  position: z.number().int().min(0).max(1000).optional(),
});

const dishSchema = z.object({
  name: z.string().trim().min(1, 'Indiquez le nom du plat.').max(80),
  description: z.string().trim().max(500).default(''),
  price: z.number().int('Prix en francs CFA entiers.').min(0).max(10_000_000),
  categoryId: z.string().min(1, 'Choisissez une catégorie.'),
  image: z.string().trim().max(1000).nullish(),
  active: z.boolean().default(true),
  popular: z.boolean().default(false),
  recipe: z.array(z.object({ stockItemId: z.string().min(1), quantity: z.number().positive('Quantité de recette invalide.').max(100_000) })).max(50).default([]),
});
// En modification, aucun champ n'est obligatoire et aucun défaut n'est appliqué.
const dishUpdateSchema = z.object({
  name: dishSchema.shape.name,
  description: z.string().trim().max(500),
  price: dishSchema.shape.price,
  categoryId: dishSchema.shape.categoryId,
  image: dishSchema.shape.image,
  active: z.boolean(),
  popular: z.boolean(),
  recipe: z.array(z.object({ stockItemId: z.string().min(1), quantity: z.number().positive().max(100_000) })).max(50),
}).partial();

@Controller()
export class MenuController {
  constructor(private readonly menu: MenuService) {}

  @Can(RestaurantPolicy, 'view')
  @Get('categories')
  categories(@CurrentUser() user: AuthUser) {
    return this.menu.categories(user.restaurantId!);
  }

  @Can(RestaurantPolicy, 'manageMenu')
  @Post('categories')
  addCategory(@CurrentUser() user: AuthUser, @Body({ schema: categorySchema }) body: z.infer<typeof categorySchema>) {
    return this.menu.addCategory(user.restaurantId!, body.name, body.position);
  }

  @Can(RestaurantPolicy, 'manageMenu')
  @Patch('categories/:id')
  updateCategory(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body({ schema: categorySchema.partial() }) body: Partial<z.infer<typeof categorySchema>>) {
    return this.menu.updateCategory(user.restaurantId!, id, body);
  }

  @Can(RestaurantPolicy, 'manageMenu')
  @Delete('categories/:id')
  @HttpCode(204)
  async removeCategory(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    await this.menu.removeCategory(user.restaurantId!, id);
  }

  @Can(RestaurantPolicy, 'view')
  @Get('dishes')
  dishes(@CurrentUser() user: AuthUser) {
    return this.menu.dishes(user.restaurantId!);
  }

  @Can(RestaurantPolicy, 'manageMenu')
  @Post('dishes')
  createDish(@CurrentUser() user: AuthUser, @Body({ schema: dishSchema }) body: z.infer<typeof dishSchema>) {
    return this.menu.createDish(user.restaurantId!, body);
  }

  @Can(RestaurantPolicy, 'manageMenu')
  @Patch('dishes/:id')
  updateDish(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body({ schema: dishUpdateSchema }) body: z.infer<typeof dishUpdateSchema>) {
    return this.menu.updateDish(user.restaurantId!, id, body);
  }

  @Can(RestaurantPolicy, 'manageMenu')
  @Delete('dishes/:id')
  @HttpCode(204)
  async removeDish(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    await this.menu.removeDish(user.restaurantId!, id);
  }
}
