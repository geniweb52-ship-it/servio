/**
 * Catalogue public des offres SERVIO (site vitrine, inscription, limites).
 * En mode API, la liste à jour vient de GET /admin/plans (super-admin) ou de l'abonnement courant.
 */
import type { Plan } from "@/lib/types";

export const PLAN_CATALOG: Plan[] = [
  {
    id: "essentiel", name: "Essentiel", monthlyPrice: 15_000, yearlyPrice: 150_000, active: true,
    description: "Pour démarrer : maquis, petits fast-foods.",
    features: ["Commandes & caisse", "Stock en portions", "Menu QR sur table", "1 point de vente", "Support WhatsApp"],
    limits: { users: 3, tables: 10, dishes: 40 },
  },
  {
    id: "pro", name: "Pro", monthlyPrice: 30_000, yearlyPrice: 300_000, active: true, highlighted: true,
    description: "Le plus choisi : restaurants et fast-foods actifs.",
    features: ["Tout Essentiel", "Mini-site de commande à distance", "Écran cuisine temps réel", "Rapports & statistiques", "Jusqu'à 10 utilisateurs"],
    limits: { users: 10, tables: 40, dishes: null },
  },
  {
    id: "business", name: "Business", monthlyPrice: 60_000, yearlyPrice: 600_000, active: true,
    description: "Pour les établissements à fort volume.",
    features: ["Tout Pro", "Utilisateurs illimités", "Tables illimitées", "Accompagnement dédié", "Export comptable"],
    limits: { users: null, tables: null, dishes: null },
  },
];

export function planById(id: string) {
  return PLAN_CATALOG.find((p) => p.id === id);
}
