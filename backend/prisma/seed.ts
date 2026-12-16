/**
 * Données de référence (pas de données de démo) : les offres SERVIO.
 * Idempotent : peut être relancé sans créer de doublons (`npx prisma db seed`).
 * Les tarifs reprennent src/lib/catalog.ts du frontend.
 */
import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient, type Prisma } from '../src/generated/prisma/client.js';

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

const plans: Prisma.PlanCreateInput[] = [
  {
    id: 'essentiel', name: 'Essentiel', monthlyPrice: 5_000, yearlyPrice: 60_000,
    description: 'Pour démarrer : maquis, petits fast-foods.',
    features: ['Commandes & caisse', 'Stock en portions', 'Menu QR sur table', '1 point de vente', 'Support WhatsApp'],
    maxUsers: 3, maxTables: 10, maxDishes: 40,
  },
  {
    id: 'pro', name: 'Pro', monthlyPrice: 10_000, yearlyPrice: 120_000, highlighted: true,
    description: 'Le plus choisi : restaurants et fast-foods actifs.',
    features: ['Tout Essentiel', 'Mini-site de commande à distance', 'Écran cuisine temps réel', 'Rapports & statistiques', "Jusqu'à 10 utilisateurs"],
    maxUsers: 10, maxTables: 40, maxDishes: null,
  },
  {
    id: 'business', name: 'Business', monthlyPrice: 15_000, yearlyPrice: 180_000,
    description: 'Pour les établissements à fort volume.',
    features: ['Tout Pro', 'Utilisateurs illimités', 'Tables illimitées', 'Accompagnement dédié', 'Export comptable'],
    maxUsers: null, maxTables: null, maxDishes: null,
  },
];

async function main() {
  for (const plan of plans) {
    await prisma.plan.upsert({ where: { id: plan.id }, create: plan, update: plan });
  }
  console.log(`Offres à jour : ${plans.map((p) => p.name).join(', ')}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
