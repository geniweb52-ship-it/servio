/**
 * Catalogue public des offres SERVIO (site vitrine, inscription, limites).
 * Tarifs validés par All-In-Tech : 5 000 / 10 000 / 15 000 FCFA par mois, essai gratuit de 3 jours.
 * Aucun tarif annuel remisé n'est défini : l'annuel vaut 12 mois.
 * En mode API, la liste à jour vient de GET /admin/plans (super-admin) ou de l'abonnement courant.
 */
import type { Plan } from "@/lib/types";

/** Durée de l'essai gratuit à l'inscription. */
export const TRIAL_DAYS = 3;

/**
 * Règlement de l'abonnement auprès d'All-In-Tech (hors application, pas de paiement en ligne).
 * Après réception, le super-admin active le compte depuis /admin.
 */
export const ALLINTECH_PAYMENT = {
  /** Numéro affiché (format lisible). */
  number: "77 650 26 98",
  /** Même numéro au format international, pour les liens tel:. */
  tel: "+221776502698",
  methods: ["Wave", "Orange Money"] as const,
};

export const PLAN_CATALOG: Plan[] = [
  {
    id: "essentiel", name: "Essentiel", monthlyPrice: 5_000, yearlyPrice: 60_000, active: true,
    description: "Pour démarrer : maquis, petits fast-foods.",
    features: ["Commandes & caisse", "Stock en portions", "Menu QR sur table", "1 point de vente", "Support WhatsApp"],
    limits: { users: 3, tables: 10, dishes: 40 },
  },
  {
    id: "pro", name: "Pro", monthlyPrice: 10_000, yearlyPrice: 120_000, active: true, highlighted: true,
    description: "Le plus choisi : restaurants et fast-foods actifs.",
    features: ["Tout Essentiel", "Mini-site de commande à distance", "Écran cuisine temps réel", "Rapports & statistiques", "Jusqu'à 10 utilisateurs"],
    limits: { users: 10, tables: 40, dishes: null },
  },
  {
    id: "business", name: "Business", monthlyPrice: 15_000, yearlyPrice: 180_000, active: true,
    description: "Pour les établissements à fort volume.",
    features: ["Tout Pro", "Utilisateurs illimités", "Tables illimitées", "Accompagnement dédié", "Export comptable"],
    limits: { users: null, tables: null, dishes: null },
  },
];

export function planById(id: string) {
  return PLAN_CATALOG.find((p) => p.id === id);
}
