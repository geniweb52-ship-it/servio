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
    login: "/auth/login", // implémenté (super-admin : renvoie l'étape de double authentification)
    register: "/auth/register", // implémenté
    me: "/auth/me", // implémenté
    password: "/auth/password", // ajouté (changer son mot de passe)
    mfaSetup: "/auth/mfa/setup", // ajouté
    mfaConfirm: "/auth/mfa/confirm", // ajouté
    mfaVerify: "/auth/mfa/verify", // ajouté
    mfaStatus: "/auth/mfa/status", // ajouté
    recoveryCodes: "/auth/mfa/recovery-codes", // ajouté
  },
  restaurant: {
    current: "/restaurant", // implémenté (GET + PATCH)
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
    list: "/orders", // ajouté (hors docs/backend.md) : en cours + du jour ; ?from=&to= pour l'historique (31 j max)
    create: "/orders", // ajouté : commande saisie en caisse, `payment` facultatif encaissé dans la même transaction
    status: (id: string) => `/orders/${id}/status`, // implémenté (étapes contrôlées par rôle, 409 si changée ailleurs)
    payment: (id: string) => `/orders/${id}/payment`, // implémenté (une seule fois, 409 sinon)
  },
  stats: {
    today: "/stats/today", // contrat
    sales: "/stats/sales", // implémenté (?from=&to=)
  },
  team: {
    // ajouté (hors docs/backend.md) : équipe gérée par le gérant, accès par mot de passe temporaire
    list: "/team", // GET liste, POST ajout → { member, temporaryPassword }
    one: (id: string) => `/team/${id}`, // PATCH, DELETE
    resetPassword: (id: string) => `/team/${id}/reset-password`, // → { temporaryPassword }
  },
  subscription: {
    request: "/subscription/request", // implémenté : le gérant choisit son offre
    // GET /subscription non nécessaire : l'abonnement arrive avec /auth/me
    invoices: "/subscription/invoices", // ajouté : paiements enregistrés par All-In-Tech
  },
  public: {
    menu: (slug: string) => `/public/${slug}/menu`, // implémenté (?table=<id> pour le QR)
    table: (slug: string, tableId: string) => `/public/${slug}/tables/${tableId}`, // non utilisé : remplacé par menu?table=
    order: (slug: string) => `/public/${slug}/orders`, // implémenté (10 / min / IP)
    tracking: (id: string) => `/public/orders/${id}`, // implémenté
  },
  admin: {
    overview: "/admin/overview", // implémenté
    system: "/admin/system", // implémenté
    restaurants: "/admin/restaurants", // implémenté (?q, ?state, ?page)
    restaurant: (id: string) => `/admin/restaurants/${id}`, // implémenté (GET fiche, PATCH infos)
    activate: (id: string) => `/admin/restaurants/${id}/activate`, // implémenté : paiement reçu → compte activé
    suspend: (id: string) => `/admin/restaurants/${id}/suspend`, // implémenté
    reactivate: (id: string) => `/admin/restaurants/${id}/reactivate`, // ajouté (hors docs/backend.md)
    extend: (id: string) => `/admin/restaurants/${id}/extend`, // ajouté
    changePlan: (id: string) => `/admin/restaurants/${id}/change-plan`, // ajouté
    archive: (id: string) => `/admin/restaurants/${id}/archive`, // ajouté (jamais de suppression)
    restore: (id: string) => `/admin/restaurants/${id}/restore`, // ajouté
    support: (id: string) => `/admin/restaurants/${id}/support-session`, // ajouté (lecture seule)
    users: "/admin/users", // implémenté
    user: (id: string) => `/admin/users/${id}`, // implémenté (PATCH)
    resetPassword: (id: string) => `/admin/users/${id}/reset-password`, // ajouté
    revokeSessions: (id: string) => `/admin/users/${id}/revoke-sessions`, // ajouté
    unlockUser: (id: string) => `/admin/users/${id}/unlock`, // ajouté
    resetMfa: (id: string) => `/admin/users/${id}/reset-2fa`, // ajouté
    admins: "/admin/admins", // ajouté (POST : nouveau super-admin)
    invoices: "/admin/invoices", // implémenté
    invoicesExport: "/admin/invoices/export", // ajouté (CSV)
    cancelInvoice: (id: string) => `/admin/invoices/${id}/cancel`, // ajouté
    plans: "/admin/plans", // implémenté
    plan: (id: string) => `/admin/plans/${id}`, // implémenté (PATCH)
    audit: "/admin/audit", // ajouté
    security: "/admin/security", // ajouté
    unlockEmail: "/admin/security/unlock", // ajouté
    errors: "/admin/errors", // ajouté
    error: (id: string) => `/admin/errors/${id}`, // ajouté
    resolveError: (id: string) => `/admin/errors/${id}/resolve`, // ajouté
    reopenError: (id: string) => `/admin/errors/${id}/reopen`, // ajouté
  },
  plans: "/plans", // ajouté (public : offres en vigueur)
  clientErrors: "/client-errors", // ajouté (public : erreurs d'écran)

} as const;
