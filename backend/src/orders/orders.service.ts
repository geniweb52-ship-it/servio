import { BadRequestException, ConflictException, ForbiddenException, Injectable } from '@nestjs/common';
import { Prisma, type OrderChannel, type OrderStatus, type PaymentMethod, type Role } from '../generated/prisma/client.js';
import { notFound, num } from '../common/serialize.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { RealtimeGateway } from '../realtime/realtime.gateway.js';

export interface OrderInput {
  channel: OrderChannel;
  tableId?: string;
  customerName?: string;
  customerPhone?: string;
  deliveryAddress?: string;
  note?: string;
  paymentMethod?: PaymentMethod;
  /** Le prix éventuellement envoyé par le client est IGNORÉ : il est relu dans le menu. */
  items: { dishId: string; quantity: number; note?: string }[];
}

export const orderInclude = { items: { select: { dishId: true, name: true, unitPrice: true, quantity: true, note: true } } } as const;
type OrderRow = Prisma.OrderGetPayload<{ include: typeof orderInclude }>;

/** Commande telle que le frontend l'attend (type Order) : sans restaurantId, champs vides omis. */
export function orderOut(o: OrderRow) {
  const { restaurantId: _r, items, ...rest } = o;
  const clean = Object.fromEntries(Object.entries(rest).filter(([, v]) => v !== null));
  // Typé comme la ligne (les champs null sont simplement absents du JSON).
  return { ...clean, items: items.map((i) => Object.fromEntries(Object.entries(i).filter(([, v]) => v !== null))) } as unknown as Omit<OrderRow, 'restaurantId'>;
}

/** Portions encore possibles pour un plat d'après sa recette et le stock (null = pas de recette, illimité). */
export function capacity(recipe: { quantity: Prisma.Decimal; stockItem: { quantity: Prisma.Decimal } }[]): number | null {
  if (!recipe.length) return null;
  return Math.min(...recipe.map((r) => (num(r.quantity) > 0 ? Math.floor(num(r.stockItem.quantity) / num(r.quantity) + 1e-9) : Infinity)));
}


/** En espèces, le montant remis (s'il est saisi) doit couvrir le total ; la monnaie se calcule côté écran. */
function checkCash(paid: { method: PaymentMethod; cashReceived?: number }, total: number) {
  if (paid.method === 'especes' && paid.cashReceived != null && paid.cashReceived < total) {
    throw new BadRequestException(`Montant remis insuffisant : il manque ${total - paid.cashReceived} F.`);
  }
}

type StaffRole = Exclude<Role, 'super_admin'>;
const ALL: StaffRole[] = ['gerant', 'manager', 'caissier', 'cuisine'];
const FRONT: StaffRole[] = ['gerant', 'manager', 'caissier'];
const MANAGERS: StaffRole[] = ['gerant', 'manager'];

/**
 * Étapes autorisées et rôles qui peuvent les faire (miroir des boutons des écrans Caisse, Cuisine, Commandes).
 * Annuler une commande déjà commencée, servie ou payée : gérant / manager seulement.
 */
const TRANSITIONS: Record<OrderStatus, Partial<Record<OrderStatus, StaffRole[]>>> = {
  nouvelle: { preparation: ALL, annulee: FRONT },
  preparation: { prete: ALL, annulee: MANAGERS },
  prete: { preparation: ALL, terminee: FRONT, annulee: MANAGERS },
  terminee: { annulee: MANAGERS }, // remboursement après coup (client mécontent, erreur de caisse)
  annulee: {},
};

const STATUS_LABEL: Record<OrderStatus, string> = {
  nouvelle: 'nouvelle', preparation: 'en préparation', prete: 'prête', terminee: 'terminée', annulee: 'annulée',
};

const DAY = 86_400_000;
const changedMeanwhile = () => new ConflictException("Cette commande vient d'être modifiée sur un autre écran. L'affichage a été mis à jour.");

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService, private readonly realtime: RealtimeGateway) {}

  /**
   * Crée une commande dans UNE transaction (docs/backend.md) :
   * 1. prix relus dans le menu (jamais ceux du client) ; 2. stock vérifié pour chaque ingrédient ;
   * 3. numéro attribué, commande créée, stock décrémenté + mouvements « vente ».
   * Le décrément est conditionnel (`quantity >= x`) : deux clients qui commandent la dernière portion
   * en même temps ne peuvent pas l'obtenir tous les deux ; le second reçoit 409 et rien n'est créé.
   */
  async create(restaurantId: string, input: OrderInput, by?: { userId?: string; userName?: string; cashierName?: string; staff?: boolean; paid?: { method: PaymentMethod; cashReceived?: number } }) {
    const { out, deltas } = await this.prisma.$transaction(async (tx) => {
      const restaurant = await tx.restaurant.findUniqueOrThrow({ where: { id: restaurantId } });

      // --- Canal, table, client ---
      let tableName: string | undefined;
      if (input.channel === 'table') {
        if (!input.tableId) throw new BadRequestException('Table manquante.');
        const table = await tx.diningTable.findFirst({ where: { id: input.tableId, restaurantId }, select: { name: true } });
        if (!table) throw new BadRequestException("Cette table n'existe plus. Demandez au personnel.");
        tableName = table.name;
      }
      // Ces réglages concernent les commandes en ligne ; en caisse, le personnel décide.
      if (!by?.staff && input.channel === 'livraison' && !restaurant.acceptsDelivery) throw new BadRequestException("Ce restaurant ne livre pas pour le moment.");
      if (!by?.staff && input.channel === 'emporter' && !restaurant.acceptsTakeaway) throw new BadRequestException("Ce restaurant ne fait pas de vente à emporter pour le moment.");
      if (input.channel === 'livraison' && !input.deliveryAddress?.trim()) throw new BadRequestException('Indiquez l’adresse de livraison.');

      // --- Plats et prix (relus en base) ---
      const ids = [...new Set(input.items.map((i) => i.dishId))];
      const dishes = await tx.dish.findMany({
        where: { id: { in: ids }, restaurantId, active: true },
        select: { id: true, name: true, price: true, recipe: { select: { stockItemId: true, quantity: true } } },
      });
      const byId = new Map(dishes.map((d) => [d.id, d]));
      const missing = ids.find((id) => !byId.has(id));
      if (missing) throw new ConflictException("Un plat de votre panier n'est plus disponible. Mettez à jour votre panier.");

      const items = input.items.map((i) => {
        const d = byId.get(i.dishId)!;
        return { dishId: d.id, name: d.name, unitPrice: d.price, quantity: i.quantity, note: i.note || null };
      });
      const subtotal = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
      const deliveryFee = input.channel === 'livraison' ? restaurant.deliveryFee : 0;
      if (!by?.staff && input.channel === 'livraison' && subtotal < restaurant.minDeliveryOrder) {
        throw new BadRequestException(`Commande minimum pour la livraison : ${restaurant.minDeliveryOrder} F.`);
      }

      if (by?.paid) checkCash(by.paid, subtotal + deliveryFee);

      // --- Stock : consommation totale par ingrédient, décrément conditionnel ---
      const consumption = new Map<string, Prisma.Decimal>();
      for (const i of items) {
        for (const r of byId.get(i.dishId)!.recipe) {
          consumption.set(r.stockItemId, (consumption.get(r.stockItemId) ?? new Prisma.Decimal(0)).plus(r.quantity.times(i.quantity)));
        }
      }
      for (const [stockItemId, qty] of consumption) {
        const updated = await tx.$executeRaw`
          UPDATE "StockItem" SET quantity = quantity - ${qty}, "updatedAt" = NOW()
          WHERE id = ${stockItemId} AND "restaurantId" = ${restaurantId} AND quantity >= ${qty}`;
        if (!updated) {
          const dish = items.find((i) => byId.get(i.dishId)!.recipe.some((r) => r.stockItemId === stockItemId));
          throw new ConflictException(`Il ne reste plus assez de « ${dish?.name ?? 'ce plat'} ». Réduisez la quantité ou choisissez un autre plat.`);
        }
      }

      // --- Numéro de commande (incrément atomique, verrouille la ligne du restaurant) ---
      const { nextOrderNumber } = await tx.restaurant.update({ where: { id: restaurantId }, data: { nextOrderNumber: { increment: 1 } }, select: { nextOrderNumber: true } });
      const number = nextOrderNumber - 1;

      const order = await tx.order.create({
        data: {
          restaurantId, number, channel: input.channel, tableId: input.channel === 'table' ? input.tableId : null, tableName,
          customerName: input.customerName || null, customerPhone: input.customerPhone || null,
          deliveryAddress: input.channel === 'livraison' ? input.deliveryAddress : null, note: input.note || null,
          subtotal, deliveryFee, total: subtotal + deliveryFee,
          paymentMethod: by?.paid?.method ?? input.paymentMethod ?? null,
          paid: !!by?.paid, cashReceived: by?.paid?.method === 'especes' ? (by.paid.cashReceived ?? null) : null, cashierName: by?.cashierName ?? null,
          items: { create: items },
        },
        include: orderInclude,
      });

      if (consumption.size) {
        await tx.stockMovement.createMany({
          data: [...consumption].map(([stockItemId, qty]) => ({
            restaurantId, stockItemId, type: 'vente' as const, quantity: qty.negated(), orderId: order.id, orderNumber: number,
            userId: by?.userId ?? null, userName: by?.userName ?? null,
          })),
        });
      }
      return { out: orderOut(order), deltas: new Map([...consumption].map(([k, q]) => [k, -q.toNumber()])) };
    });
    this.realtime.orderCreated(restaurantId, out);
    await this.realtime.stockChanged(restaurantId, deltas);
    return out;
  }

  /**
   * Commandes du restaurant pour les écrans du personnel.
   * Sans période : celles en cours (quel que soit le jour) + toutes celles du jour (Dakar = UTC).
   * Avec `from`/`to` (AAAA-MM-JJ, 31 jours maximum) : l'historique de la période.
   */
  async list(restaurantId: string, range?: { from: string; to: string }) {
    let where: Prisma.OrderWhereInput;
    if (range) {
      const from = new Date(`${range.from}T00:00:00.000Z`);
      const end = new Date(new Date(`${range.to}T00:00:00.000Z`).getTime() + DAY);
      const span = end.getTime() - from.getTime();
      if (span <= 0 || span > 31 * DAY) throw new BadRequestException('Période invalide (31 jours maximum).');
      where = { restaurantId, createdAt: { gte: from, lt: end } };
    } else {
      const today = new Date(new Date().toISOString().slice(0, 10) + 'T00:00:00.000Z');
      where = { restaurantId, OR: [{ status: { in: ['nouvelle', 'preparation', 'prete'] } }, { createdAt: { gte: today } }] };
    }
    const rows = await this.prisma.order.findMany({ where, include: orderInclude, orderBy: { createdAt: 'desc' }, take: 1000 });
    return rows.map(orderOut);
  }

  /**
   * Fait avancer une commande d'une étape. La mise à jour est conditionnelle (statut et paiement relus) :
   * si un autre écran l'a changée entre-temps, la seconde action reçoit 409 au lieu d'écraser la première.
   * Annulation d'une commande encore « nouvelle » : les portions reviennent en stock.
   * Annulation d'une commande payée : gérant / manager, et elle est marquée remboursée.
   */
  async setStatus(user: { id: string; name: string; role: Role; restaurantId: string }, id: string, next: OrderStatus) {
    const { out, restocked } = await this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findFirst({ where: { id, restaurantId: user.restaurantId } });
      if (!order) throw notFound('Commande');
      if (order.status === next) return { out: orderOut(await tx.order.findUniqueOrThrow({ where: { id }, include: orderInclude })), restocked: new Map<string, number>() };

      const roles = TRANSITIONS[order.status][next];
      if (!roles) throw new ConflictException(`Impossible : la commande #${order.number} est ${STATUS_LABEL[order.status]}.`);
      const role = user.role as StaffRole;
      if (!roles.includes(role)) {
        throw new ForbiddenException(next === 'annulee'
          ? 'Seul le gérant ou le manager peut annuler une commande déjà commencée ou servie.'
          : "Votre rôle ne permet pas cette action.");
      }
      if (next === 'annulee' && order.paid && !MANAGERS.includes(role)) {
        throw new ForbiddenException('Cette commande est déjà payée : seul le gérant ou le manager peut l\'annuler (remboursement).');
      }
      if (next === 'terminee' && !order.paid) throw new ConflictException(`Encaissez la commande #${order.number} avant de la clôturer.`);

      const now = new Date();
      const data: Prisma.OrderUpdateManyMutationInput = { status: next };
      if (next === 'preparation' && order.status === 'nouvelle') data.acceptedAt = now;
      if (next === 'preparation' && order.status === 'prete') data.readyAt = null;
      if (next === 'prete') data.readyAt = now;
      if (next === 'annulee') { data.cancelledAt = now; if (order.paid) data.refundedAt = now; }

      const { count } = await tx.order.updateMany({ where: { id, status: order.status, paid: order.paid }, data });
      if (!count) throw changedMeanwhile();
      const restocked = new Map<string, number>();

      if (next === 'annulee' && order.status === 'nouvelle') {
        const sold = await tx.stockMovement.groupBy({
          by: ['stockItemId'], where: { orderId: id, type: 'vente' }, _sum: { quantity: true },
        });
        const back = sold.filter((m) => m._sum.quantity && m._sum.quantity.lt(0));
        for (const m of back) {
          restocked.set(m.stockItemId, m._sum.quantity!.negated().toNumber());
          await tx.stockItem.update({ where: { id: m.stockItemId }, data: { quantity: { increment: m._sum.quantity!.negated() } } });
        }
        if (back.length) {
          await tx.stockMovement.createMany({
            data: back.map((m) => ({
              restaurantId: user.restaurantId, stockItemId: m.stockItemId, type: 'vente' as const, quantity: m._sum.quantity!.negated(),
              reason: `Commande #${order.number} annulée : portions remises en stock`, orderId: id, orderNumber: order.number,
              userId: user.id, userName: user.name,
            })),
          });
        }
      }
      return { out: orderOut(await tx.order.findUniqueOrThrow({ where: { id }, include: orderInclude })), restocked };
    });
    this.realtime.orderUpdated(user.restaurantId, out);
    await this.realtime.stockChanged(user.restaurantId, restocked);
    return out;
  }

  /** Encaissement, une seule fois : deux caisses qui encaissent en même temps → une seule réussit (409 pour l'autre). */
  async pay(user: { name: string; restaurantId: string }, id: string, payment: { method: PaymentMethod; cashReceived?: number }) {
    const order = await this.prisma.order.findFirst({ where: { id, restaurantId: user.restaurantId }, select: { number: true, total: true, paid: true, status: true } });
    if (!order) throw notFound('Commande');
    if (order.status === 'annulee') throw new ConflictException(`La commande #${order.number} est annulée : rien à encaisser.`);
    if (order.paid) throw new ConflictException(`La commande #${order.number} est déjà encaissée.`);
    checkCash(payment, order.total);
    const { count } = await this.prisma.order.updateMany({
      where: { id, paid: false, status: { not: 'annulee' } },
      data: {
        paid: true, paymentMethod: payment.method, cashierName: user.name,
        cashReceived: payment.method === 'especes' ? (payment.cashReceived ?? null) : null,
      },
    });
    if (!count) throw new ConflictException(`La commande #${order.number} vient d'être encaissée ou annulée sur un autre écran.`);
    const out = orderOut(await this.prisma.order.findUniqueOrThrow({ where: { id }, include: orderInclude }));
    this.realtime.orderUpdated(user.restaurantId, out);
    return out;
  }

  /** Suivi public d'une commande (lien reçu par le client). */
  async track(id: string) {
    const o = await this.prisma.order.findUnique({
      where: { id },
      include: { ...orderInclude, restaurant: { select: { name: true, slug: true, phone: true, logoColor: true } } },
    });
    if (!o) throw notFound('Commande');
    const { restaurant, ...order } = o;
    return { order: orderOut(order), restaurant };
  }
}
