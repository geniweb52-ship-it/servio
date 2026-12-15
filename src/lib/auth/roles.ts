import type { Restaurant, Role } from "@/lib/types";

export type Permission =
  | "dashboard.view"
  | "orders.view"
  | "orders.manage"
  | "orders.pay"
  | "stock.manage"
  | "menu.manage"
  | "tables.manage"
  | "reports.view"
  | "team.manage"
  | "settings.manage"
  | "subscription.manage"
  | "pos.use"
  | "kitchen.use"
  | "platform.admin";

/** Permissions par défaut de chaque rôle. */
const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  super_admin: ["platform.admin"],
  gerant: [
    "dashboard.view", "orders.view", "orders.manage", "orders.pay", "stock.manage", "menu.manage", "tables.manage",
    "reports.view", "team.manage", "settings.manage", "subscription.manage", "pos.use", "kitchen.use",
  ],
  // Le manager gère l'opérationnel, jamais l'équipe ni l'abonnement.
  // Les tables dépendent d'une autorisation donnée par le gérant.
  manager: ["dashboard.view", "orders.view", "orders.manage", "orders.pay", "stock.manage", "menu.manage", "tables.manage", "pos.use", "kitchen.use"],
  caissier: ["orders.view", "orders.pay", "pos.use"],
  cuisine: ["kitchen.use"],
};

export function can(role: Role | undefined, perm: Permission, restaurant?: Pick<Restaurant, "managerCanManageTables">) {
  if (!role) return false;
  if (role === "manager" && perm === "tables.manage" && restaurant && !restaurant.managerCanManageTables) return false;
  return ROLE_PERMISSIONS[role].includes(perm);
}

export const roleLabel: Record<Role, string> = {
  super_admin: "Super-admin",
  gerant: "Gérant",
  manager: "Manager",
  caissier: "Caissier",
  cuisine: "Cuisine",
};

export const roleDescription: Record<Role, string> = {
  super_admin: "Supervise toute la plateforme All-In-Tech.",
  gerant: "Accès complet au restaurant, à l'équipe et à l'abonnement.",
  manager: "Gère les commandes, le stock, le menu et les tables (si autorisé).",
  caissier: "Prend les commandes, encaisse et consulte l'historique des ventes.",
  cuisine: "Voit les commandes à préparer sur l'écran cuisine.",
};

/** Page d'accueil de chaque rôle après connexion. */
export const roleHome: Record<Role, string> = {
  super_admin: "/admin",
  gerant: "/dashboard",
  manager: "/dashboard",
  caissier: "/caisse",
  cuisine: "/cuisine",
};
