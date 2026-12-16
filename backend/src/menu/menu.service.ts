import { BadRequestException, Injectable } from '@nestjs/common';
import { dishOut, limitReached, notFound } from '../common/serialize.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { planLimits } from '../subscription/limits.js';

export interface DishInput {
  name: string;
  description: string;
  price: number;
  categoryId: string;
  image?: string | null;
  active: boolean;
  popular: boolean;
  recipe: { stockItemId: string; quantity: number }[];
}

const withRecipe = { recipe: { select: { stockItemId: true, quantity: true } } } as const;

@Injectable()
export class MenuService {
  constructor(private readonly prisma: PrismaService) {}

  /* ---------- Catégories ---------- */

  categories(restaurantId: string) {
    return this.prisma.menuCategory.findMany({ where: { restaurantId }, orderBy: { position: 'asc' }, select: { id: true, name: true, position: true } });
  }

  async addCategory(restaurantId: string, name: string, position?: number) {
    const pos = position ?? (await this.prisma.menuCategory.count({ where: { restaurantId } }));
    return this.prisma.menuCategory.create({ data: { restaurantId, name, position: pos }, select: { id: true, name: true, position: true } });
  }

  async updateCategory(restaurantId: string, id: string, data: { name?: string; position?: number }) {
    const res = await this.prisma.menuCategory.updateManyAndReturn({ where: { id, restaurantId }, data, select: { id: true, name: true, position: true } });
    if (!res[0]) throw notFound('Catégorie');
    return res[0];
  }

  /** Une catégorie qui contient encore des plats ne peut pas être supprimée. */
  async removeCategory(restaurantId: string, id: string) {
    const dishes = await this.prisma.dish.count({ where: { restaurantId, categoryId: id } });
    if (dishes) throw new BadRequestException(`Cette catégorie contient encore ${dishes} plat(s) : déplacez-les ou supprimez-les d'abord.`);
    const { count } = await this.prisma.menuCategory.deleteMany({ where: { id, restaurantId } });
    if (!count) throw notFound('Catégorie');
  }

  /* ---------- Plats ---------- */

  async dishes(restaurantId: string) {
    const rows = await this.prisma.dish.findMany({ where: { restaurantId }, orderBy: [{ categoryId: 'asc' }, { name: 'asc' }], include: withRecipe });
    return rows.map(({ restaurantId: _r, createdAt: _c, updatedAt: _u, ...d }) => dishOut(d));
  }

  async createDish(restaurantId: string, input: DishInput) {
    const { dishes: max } = await planLimits(this.prisma, restaurantId);
    if (max !== null && (await this.prisma.dish.count({ where: { restaurantId } })) >= max) throw limitReached('plats', max);
    await this.checkRefs(restaurantId, input.categoryId, input.recipe);
    const { recipe, ...data } = input;
    const d = await this.prisma.dish.create({
      data: { ...data, restaurantId, recipe: { create: mergeRecipe(recipe) } },
      include: withRecipe,
    });
    return this.out(d);
  }

  /** Mise à jour partielle ; si `recipe` est fournie, elle remplace entièrement l'ancienne. */
  async updateDish(restaurantId: string, id: string, input: Partial<DishInput>) {
    const exists = await this.prisma.dish.findFirst({ where: { id, restaurantId }, select: { id: true } });
    if (!exists) throw notFound('Plat');
    await this.checkRefs(restaurantId, input.categoryId, input.recipe);
    const { recipe, ...data } = input;
    const d = await this.prisma.dish.update({
      where: { id },
      data: { ...data, ...(recipe ? { recipe: { deleteMany: {}, create: mergeRecipe(recipe) } } : {}) },
      include: withRecipe,
    });
    return this.out(d);
  }

  async removeDish(restaurantId: string, id: string) {
    const { count } = await this.prisma.dish.deleteMany({ where: { id, restaurantId } });
    if (!count) throw notFound('Plat');
  }

  /** La catégorie et chaque ingrédient de la recette doivent appartenir au même restaurant. */
  private async checkRefs(restaurantId: string, categoryId?: string, recipe?: { stockItemId: string }[]) {
    if (categoryId) {
      const cat = await this.prisma.menuCategory.findFirst({ where: { id: categoryId, restaurantId }, select: { id: true } });
      if (!cat) throw new BadRequestException('Catégorie introuvable.');
    }
    if (recipe?.length) {
      const ids = [...new Set(recipe.map((r) => r.stockItemId))];
      const found = await this.prisma.stockItem.count({ where: { restaurantId, id: { in: ids } } });
      if (found !== ids.length) throw new BadRequestException('Un ingrédient de la recette est introuvable dans votre stock.');
    }
  }

  private out(d: Parameters<typeof dishOut>[0] & { restaurantId: string; createdAt: Date; updatedAt: Date }) {
    const { restaurantId: _r, createdAt: _c, updatedAt: _u, ...rest } = d;
    return dishOut(rest);
  }
}

/** Un même ingrédient saisi deux fois : on additionne les quantités (clé unique plat + ingrédient). */
function mergeRecipe(recipe: { stockItemId: string; quantity: number }[]) {
  const m = new Map<string, number>();
  for (const r of recipe) m.set(r.stockItemId, (m.get(r.stockItemId) ?? 0) + r.quantity);
  return [...m].map(([stockItemId, quantity]) => ({ stockItemId, quantity }));
}
