import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { z } from 'zod';
import type { AuthUser } from '../auth/auth.types.js';
import { RestaurantPolicy } from '../auth/policies.js';
import { limitReached, notFound } from '../common/serialize.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { planLimits } from '../subscription/limits.js';

const tableSchema = z.object({
  name: z.string().trim().min(1, 'Indiquez le nom de la table.').max(40),
  zone: z.string().trim().max(40).default('Salle'),
  seats: z.number().int().min(1).max(100).default(4),
});
const tableUpdateSchema = z.object({ name: tableSchema.shape.name, zone: z.string().trim().max(40), seats: z.number().int().min(1).max(100) }).partial();

const select = { id: true, name: true, zone: true, seats: true } as const;

@Controller('tables')
export class TablesController {
  constructor(private readonly prisma: PrismaService) {}

  @Can(RestaurantPolicy, 'view')
  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.prisma.diningTable.findMany({ where: { restaurantId: user.restaurantId! }, orderBy: [{ zone: 'asc' }, { name: 'asc' }], select });
  }

  @Can(RestaurantPolicy, 'manageTables')
  @Post()
  async create(@CurrentUser() user: AuthUser, @Body({ schema: tableSchema }) body: z.infer<typeof tableSchema>) {
    const restaurantId = user.restaurantId!;
    const { tables: max } = await planLimits(this.prisma, restaurantId);
    if (max !== null && (await this.prisma.diningTable.count({ where: { restaurantId } })) >= max) throw limitReached('tables', max);
    return this.prisma.diningTable.create({ data: { ...body, restaurantId }, select });
  }

  @Can(RestaurantPolicy, 'manageTables')
  @Patch(':id')
  async update(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body({ schema: tableUpdateSchema }) body: z.infer<typeof tableUpdateSchema>) {
    const res = await this.prisma.diningTable.updateManyAndReturn({ where: { id, restaurantId: user.restaurantId! }, data: body, select });
    if (!res[0]) throw notFound('Table');
    return res[0];
  }

  /** Les commandes passées sur cette table restent dans l'historique (lien vers la table retiré). */
  @Can(RestaurantPolicy, 'manageTables')
  @Delete(':id')
  @HttpCode(204)
  async remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    const { count } = await this.prisma.diningTable.deleteMany({ where: { id, restaurantId: user.restaurantId! } });
    if (!count) throw notFound('Table');
  }
}
