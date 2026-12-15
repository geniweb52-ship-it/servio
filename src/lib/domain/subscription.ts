import type { SubscriptionStatus } from "@/lib/types";

export const subscriptionStatusMeta: Record<SubscriptionStatus, { label: string; tone: "ok" | "warn" | "bad" | "info" | "neutral" }> = {
  essai: { label: "Période d'essai", tone: "info" },
  actif: { label: "Actif", tone: "ok" },
  impaye: { label: "Paiement en attente", tone: "warn" },
  suspendu: { label: "Suspendu", tone: "bad" },
  resilie: { label: "Résilié", tone: "neutral" },
};
