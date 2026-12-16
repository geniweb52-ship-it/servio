import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma, type MovementType } from '../generated/prisma/client.js';
import type { AuthUser } from '../auth/auth.types.js';
import { movementOut, notFound, stockItemOut } from '../common/serialize.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { RealtimeGateway } from '../realtime/realtime.gateway.js';

export interface StockItemInput {
  name: string;
  unit: string;
  category: string;
  quantity: number;
  alertThreshold: number;
  unitCost: number;
}

@Injectable()
export class StockService {
  constructor(private readonly prisma: PrismaService, private readonly realtime: RealtimeGateway) {}

  async list(restaurantId: string) {
    const items = await this.prisma.stockItem.findMany({ where: { restaurantId }, orderBy: [{ category: 'asc' }, { name: 'asc' }] });
    return items.map(stockItemOut);
  }

  /** Nouvel article : la quantité de départ est enregistrée comme une entrée « Stock initial » (historique complet). */
  async create(user: AuthUser, input: StockItemInput) {
    const restaurantId = user.restaurantId!;
    const { quantity, ...rest } = input;
    const item = await this.prisma.$transaction(async (tx) => {
      const created = await tx.stockItem.create({ data: { ...rest, restaurantId, quantity } });
      if (quantity > 0) {
        await tx.stockMovement.create({
          data: { restaurantId, stockItemId: created.id, type: 'entree', quantity, reason: 'Stock initial', userId: user.id, userName: user.name },
        });
      }
      return created;
    });
    return stockItemOut(item);
  }

  /**
   * Modification de la fiche. La quantité n'est PAS modifiable ici : elle ne change que par un mouvement
   * (entrée, sortie, inventaire, vente), pour que l'historique reste juste.
   */
  async update(restaurantId: string, id: string, input: Partial<Omit<StockItemInput, 'quantity'>>) {
    const res = await this.prisma.stockItem.updateManyAndReturn({ where: { id, restaurantId }, data: input });
    if (!res[0]) throw notFound('Article');
    return stockItemOut(res[0]);
  }

  /** Supprime l'article ; il est retiré des recettes qui l'utilisaient. */
  async remove(restaurantId: string, id: string) {
    const { count } = await this.prisma.stockItem.deleteMany({ where: { id, restaurantId } });
    if (!count) throw notFound('Article');
  }

  /**
   * Mouvement manuel. `quantity` est signée (entrée > 0, sortie < 0, ajustement = écart compté).
   * Mise à jour atomique en SQL : deux mouvements simultanés ne s'écrasent pas, et le stock ne passe jamais sous 0.
   */
  async move(user: AuthUser, stockItemId: string, type: Exclude<MovementType, 'vente'>, quantity: number, reason?: string) {
    if (type === 'entree' && quantity <= 0) throw new BadRequestException('Une entrée doit être positive.');
    if (type === 'sortie' && quantity >= 0) throw new BadRequestException('Une sortie doit être négative.');
    if (quantity === 0) throw new BadRequestException('Quantité nulle : rien à enregistrer.');
    const restaurantId = user.restaurantId!;
    const delta = new Prisma.Decimal(quantity);

    const before = await this.prisma.stockItem.findFirst({ where: { id: stockItemId, restaurantId }, select: { quantity: true } });
    const movement = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.$executeRaw`
        UPDATE "StockItem" SET quantity = GREATEST(quantity + ${delta}, 0), "updatedAt" = NOW()
        WHERE id = ${stockItemId} AND "restaurantId" = ${restaurantId}`;
      if (!updated) throw notFound('Article');
      const m = await tx.stockMovement.create({
        data: { restaurantId, stockItemId, type, quantity: delta, reason: reason || null, userId: user.id, userName: user.name },
      });
      return movementOut(m);
    });
    // Variation réelle (le stock ne descend pas sous 0) pour prévenir les écrans et détecter le passage sous le seuil.
    const after = await this.prisma.stockItem.findFirst({ where: { id: stockItemId }, select: { quantity: true } });
    if (before && after) await this.realtime.stockChanged(restaurantId, new Map([[stockItemId, after.quantity.minus(before.quantity).toNumber()]]));
    return movement;
  }

  async movements(restaurantId: string, q: { stockItemId?: string; from?: Date; to?: Date }) {
    const rows = await this.prisma.stockMovement.findMany({
      where: {
        restaurantId,
        ...(q.stockItemId ? { stockItemId: q.stockItemId } : {}),
        ...(q.from || q.to ? { createdAt: { ...(q.from ? { gte: q.from } : {}), ...(q.to ? { lte: q.to } : {}) } } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 800,
    });
    return rows.map(movementOut);
  }
}
