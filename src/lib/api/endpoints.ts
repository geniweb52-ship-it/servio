/**
 * Routes de l'API NestJS — source unique côté frontend.
 *
 * ✅ Les routes marquées « contrat » viennent de docs/backend.md.
 * 🟠 Les routes marquées « proposé » sont NÉCESSAIRES aux écrans mais n'existent pas encore
 *    dans le contrat : elles devront être validées / implémentées côté backend.
 *    (voir la section « Extensions proposées » de docs/backend.md)
 */
export const endpoints = {
  auth: {
    login: "/auth/login", // contrat
    register: "/auth/register", // proposé
    me: "/auth/me", // proposé
  },
  restaurant: {
    current: "/restaurant", // contrat (PATCH) — GET proposé
  },
  stock: {
    items: "/stock-items", // contrat
    item: (id: string) => `/stock-items/${id}`, // contrat
    movements: (id: string) => `/stock-items/${id}/movements`, // contrat
    allMovements: "/stock-movements", // contrat
  },
  menu: {
    dishes: "/dishes", // contrat
    dish: (id: string) => `/dishes/${id}`, // contrat
    categories: "/categories", // contrat
  },
  tables: {
    list: "/tables", // contrat
    one: (id: string) => `/tables/${id}`, // contrat
  },
  orders: {
    list: "/orders", // proposé (liste filtrée côté personnel)
    create: "/orders", // proposé (commande saisie en caisse)
    status: (id: string) => `/orders/${id}/status`, // contrat
    payment: (id: string) => `/orders/${id}/payment`, // contrat
  },
  stats: {
    today: "/stats/today", // contrat
    sales: "/stats/sales", // proposé (?from=&to=)
  },
  team: {
    list: "/users", // proposé
    one: (id: string) => `/users/${id}`, // proposé
  },
  subscription: {
    current: "/subscription", // proposé
    invoices: "/subscription/invoices", // proposé
  },
  public: {
    menu: (slug: string) => `/public/${slug}/menu`, // contrat
    table: (slug: string, tableId: string) => `/public/${slug}/tables/${tableId}`, // contrat
    order: (slug: string) => `/public/${slug}/orders`, // contrat
    tracking: (id: string) => `/public/orders/${id}`, // contrat
  },
  admin: {
    overview: "/admin/overview", // proposé
    restaurants: "/admin/restaurants", // proposé
    restaurant: (id: string) => `/admin/restaurants/${id}`, // proposé
    plans: "/admin/plans", // proposé
    plan: (id: string) => `/admin/plans/${id}`, // proposé
    invoices: "/admin/invoices", // proposé
    users: "/admin/users", // proposé
    user: (id: string) => `/admin/users/${id}`, // proposé
    settings: "/admin/settings", // proposé
  },
} as const;
