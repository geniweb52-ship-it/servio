import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import type { BillingCycle, PaymentMethod, PlanId } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { withAccess } from './subscription.access.js';

/** Ajoute 1 mois ou 12 mois (calendaires) à une date. */
export function addPeriod(from: Date, cycle: BillingCycle): Date {
  const d = new Date(from);
  d.setMonth(d.getMonth() + (cycle === 'annuel' ? 12 : 1));
  return d;
}

@Injectable()
export class SubscriptionService {
  constructor(private readonly prisma: PrismaService) {}

  /** Le gérant choisit son offre : la demande attend le paiement externe et l'activation par All-In-Tech. */
  async request(restaurantId: string, planId: PlanId, cycle: BillingCycle) {
    const plan = await this.prisma.plan.findUnique({ where: { id: planId } });
    if (!plan?.active) throw new BadRequestException("Cette offre n'est pas disponible.");
    const sub = await this.prisma.subscription.update({
      where: { restaurantId },
      data: { requestedPlanId: planId, requestedCycle: cycle, requestedAt: new Date() },
    });
    return withAccess(sub);
  }

  /**
   * Activation par le super-admin après réception du paiement (hors application).
   * Prolonge la période à partir de la fin de la période en cours si elle n'est pas échue,
   * sinon à partir d'aujourd'hui, et enregistre la facture payée.
   */
  async activate(restaurantId: string, input: { planId: PlanId; cycle: BillingCycle; method: PaymentMethod }) {
    return this.prisma.$transaction(async (tx) => {
      const current = await tx.subscription.findUnique({ where: { restaurantId } });
      if (!current) throw new NotFoundException('Restaurant introuvable.');
      const r = await tx.restaurant.findUniqueOrThrow({ where: { id: restaurantId }, select: { archivedAt: true } });
      if (r.archivedAt) throw new ConflictException("Ce restaurant est archivé : restaurez-le avant de valider un paiement.");
      const plan = await tx.plan.findUnique({ where: { id: input.planId } });
      if (!plan) throw new BadRequestException('Offre inconnue.');

      const now = new Date();
      const stillPaid = current.status === 'actif' && current.renewsAt > now;
      const renewsAt = addPeriod(stillPaid ? current.renewsAt : now, input.cycle);
      const amount = input.cycle === 'annuel' ? plan.yearlyPrice : plan.monthlyPrice;

      const year = now.getFullYear();
      const count = await tx.invoice.count({ where: { number: { startsWith: `SRV-${year}-` } } });
      const invoice = await tx.invoice.create({
        data: {
          number: `SRV-${year}-${String(count + 1).padStart(5, '0')}`,
          restaurantId, planId: plan.id, amount, status: 'payee', method: input.method, paidAt: now,
        },
      });

      const sub = await tx.subscription.update({
        where: { restaurantId },
        data: {
          status: 'actif', planId: plan.id, cycle: input.cycle, renewsAt,
          ...(stillPaid ? {} : { startedAt: now }),
          requestedPlanId: null, requestedCycle: null, requestedAt: null,
        },
      });
      return { subscription: withAccess(sub), invoice };
    });
  }

  /** Suspension manuelle (impayé, fraude…) : l'espace est bloqué, rien n'est supprimé. */
  async suspend(restaurantId: string) {
    const current = await this.current(restaurantId);
    if (current.restaurant.archivedAt) throw new ConflictException('Ce restaurant est archivé.');
    const sub = await this.prisma.subscription.update({ where: { restaurantId }, data: { status: 'suspendu' } });
    return withAccess(sub);
  }

  /** Lève une suspension : retour à l'essai, ou à l'offre payée (bloqué de nouveau si la période est échue). */
  async reactivate(restaurantId: string) {
    const current = await this.current(restaurantId);
    if (current.restaurant.archivedAt) throw new ConflictException("Ce restaurant est archivé : restaurez-le d'abord.");
    if (current.status !== 'suspendu') throw new ConflictException("Ce restaurant n'est pas suspendu.");
    const sub = await this.prisma.subscription.update({ where: { restaurantId }, data: { status: current.planId ? 'actif' : 'essai' } });
    return withAccess(sub);
  }

  /** Prolonge l'essai ou la période en cours (geste commercial), à partir de sa fin si elle n'est pas passée. */
  async extend(restaurantId: string, days: number) {
    const current = await this.current(restaurantId);
    if (current.restaurant.archivedAt || current.status === 'suspendu' || current.status === 'resilie') {
      throw new ConflictException("Réactivez d'abord ce restaurant.");
    }
    const from = current.renewsAt > new Date() ? current.renewsAt : new Date();
    const sub = await this.prisma.subscription.update({
      where: { restaurantId },
      data: { renewsAt: new Date(from.getTime() + days * 86_400_000), status: current.status === 'impaye' ? 'actif' : current.status },
    });
    return withAccess(sub);
  }

  /** Corrige l'offre d'un restaurant déjà payé (sans facture ni changement de date). */
  async changePlan(restaurantId: string, planId: PlanId, cycle: BillingCycle) {
    const current = await this.current(restaurantId);
    if (current.status !== 'actif') throw new ConflictException('Seul un abonnement payé peut changer d’offre ici. Pour un premier paiement, utilisez « Valider un paiement ».');
    const plan = await this.prisma.plan.findUnique({ where: { id: planId } });
    if (!plan) throw new BadRequestException('Offre inconnue.');
    const sub = await this.prisma.subscription.update({ where: { restaurantId }, data: { planId, cycle } });
    return withAccess(sub);
  }

  /**
   * Archive (jamais de suppression) : masqué des listes, mini-site et espace bloqués,
   * tous les comptes du restaurant déconnectés. Les données restent, restaurables.
   */
  async archive(restaurantId: string) {
    const current = await this.current(restaurantId);
    if (current.restaurant.archivedAt) throw new ConflictException('Ce restaurant est déjà archivé.');
    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.restaurant.update({ where: { id: restaurantId }, data: { archivedAt: now, isOpen: false } }),
      this.prisma.subscription.update({ where: { restaurantId }, data: { status: 'resilie' } }),
      this.prisma.user.updateMany({ where: { restaurantId }, data: { sessionsRevokedAt: now } }),
    ]);
  }

  /** Sort un restaurant des archives : il revient suspendu, à réactiver ou à faire payer. */
  async restore(restaurantId: string) {
    const current = await this.current(restaurantId);
    if (!current.restaurant.archivedAt) throw new ConflictException("Ce restaurant n'est pas archivé.");
    await this.prisma.$transaction([
      this.prisma.restaurant.update({ where: { id: restaurantId }, data: { archivedAt: null } }),
      this.prisma.subscription.update({ where: { restaurantId }, data: { status: 'suspendu' } }),
    ]);
  }

  private async current(restaurantId: string) {
    const sub = await this.prisma.subscription.findUnique({ where: { restaurantId }, include: { restaurant: { select: { archivedAt: true } } } });
    if (!sub) throw new NotFoundException('Restaurant introuvable.');
    return sub;
  }
}
