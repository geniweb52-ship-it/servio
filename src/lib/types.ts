// Types partagés — calqués sur le schéma Prisma / l'API NestJS (voir docs/backend.md).

export type ID = string;

/* ------------------------------------------------------------------ */
/* Rôles                                                              */
/* ------------------------------------------------------------------ */

/** super_admin = équipe All-In-Tech. Les autres rôles sont rattachés à un restaurant. */
export type Role = "super_admin" | "gerant" | "manager" | "caissier" | "cuisine";

/* ------------------------------------------------------------------ */
/* Restaurant                                                         */
/* ------------------------------------------------------------------ */

export interface Restaurant {
  id: ID;
  name: string;
  slug: string; // lien public : /r/{slug}
  tagline: string;
  phone: string;
  address: string;
  city: string;
  logoColor: string;
  acceptsTakeaway: boolean;
  acceptsDelivery: boolean;
  deliveryFee: number;
  minDeliveryOrder: number;
  openingHours: string;
  isOpen: boolean;
  /** Le gérant peut autoriser les managers à gérer les tables. */
  managerCanManageTables: boolean;
  /** Seuil (minutes) au-delà duquel une commande est signalée en retard. */
  lateAfterMinutes: number;
}

export interface StaffMember {
  id: ID;
  name: string;
  email: string;
  phone: string;
  role: Exclude<Role, "super_admin">;
  active: boolean;
  lastSeenAt?: string;
  /** Mot de passe temporaire pas encore changé (la personne ne s'est pas encore vraiment connectée). */
  mustChangePassword?: boolean;
  createdAt: string;
}

/* ------------------------------------------------------------------ */
/* Stock                                                              */
/* ------------------------------------------------------------------ */

/** Unité définie librement : portion, pièce, canette, bouteille, sachet, kg, litre… */
export interface StockItem {
  id: ID;
  name: string;
  unit: string;
  quantity: number; // peut être décimal (kg, litre)
  alertThreshold: number;
  unitCost: number; // coût d'achat d'une unité (FCFA)
  category: string;
}

export type MovementType = "entree" | "sortie" | "vente" | "ajustement";

export interface StockMovement {
  id: ID;
  stockItemId: ID;
  type: MovementType;
  quantity: number; // positif = entrée, négatif = sortie
  reason?: string;
  orderNumber?: number;
  userName?: string;
  createdAt: string;
}

/* ------------------------------------------------------------------ */
/* Menu                                                               */
/* ------------------------------------------------------------------ */

export interface MenuCategory {
  id: ID;
  name: string;
  position: number;
}

export interface RecipeLine {
  stockItemId: ID;
  quantity: number;
}

export interface Dish {
  id: ID;
  name: string;
  description: string;
  price: number;
  categoryId: ID;
  image?: string;
  recipe: RecipeLine[];
  active: boolean;
  popular?: boolean;
}

/* ------------------------------------------------------------------ */
/* Tables                                                             */
/* ------------------------------------------------------------------ */

export interface Table {
  id: ID;
  name: string;
  zone: string;
  seats: number;
}

/* ------------------------------------------------------------------ */
/* Commandes                                                          */
/* ------------------------------------------------------------------ */

export type OrderChannel = "table" | "comptoir" | "emporter" | "livraison";
export type OrderStatus = "nouvelle" | "preparation" | "prete" | "terminee" | "annulee";
export type PaymentMethod = "especes" | "wave" | "orange_money" | "carte";

export interface OrderItem {
  dishId: ID;
  name: string;
  unitPrice: number;
  quantity: number;
  note?: string;
}

export interface Order {
  id: ID;
  number: number;
  channel: OrderChannel;
  tableId?: ID;
  tableName?: string;
  customerName?: string;
  customerPhone?: string;
  deliveryAddress?: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  note?: string;
  status: OrderStatus;
  paid: boolean;
  paymentMethod?: PaymentMethod;
  /** Montant remis par le client en espèces (rendu monnaie). */
  cashReceived?: number;
  cashierName?: string;
  acceptedAt?: string;
  readyAt?: string;
  cancelledAt?: string;
  /** Commande payée puis annulée : l'argent a été rendu au client. */
  refundedAt?: string;
  createdAt: string;
  updatedAt: string;
}

/* ------------------------------------------------------------------ */
/* Abonnements & plateforme (super-admin)                             */
/* ------------------------------------------------------------------ */

export type PlanId = "essentiel" | "pro" | "business";

export interface Plan {
  id: PlanId;
  name: string;
  monthlyPrice: number; // FCFA
  yearlyPrice: number; // FCFA (par an)
  description: string;
  features: string[];
  limits: { users: number | null; tables: number | null; dishes: number | null };
  highlighted?: boolean;
  active: boolean;
}

export type SubscriptionStatus = "essai" | "actif" | "impaye" | "suspendu" | "resilie";
export type BillingCycle = "mensuel" | "annuel";

export interface Subscription {
  /** Vide pendant l'essai gratuit : l'offre est choisie au moment du paiement auprès d'All-In-Tech. */
  planId: PlanId | null;
  /** Offre demandée par le gérant, en attente du paiement externe et de l'activation par All-In-Tech. */
  requestedPlanId?: PlanId | null;
  requestedCycle?: BillingCycle | null;
  requestedAt?: string | null;
  /** Calculé par l'API : false quand l'essai ou la période payée est terminée, ou le compte suspendu. */
  active?: boolean;
  blockedReason?: "essai_termine" | "renouvellement" | "suspendu" | "resilie" | null;
  status: SubscriptionStatus;
  cycle: BillingCycle;
  startedAt: string;
  renewsAt: string;
}

export interface Invoice {
  id: ID;
  number: string;
  restaurantId: ID;
  restaurantName: string;
  planId: PlanId;
  amount: number;
  status: "payee" | "en_attente" | "en_retard";
  method?: PaymentMethod;
  issuedAt: string;
  paidAt?: string;
}

/** Vue d'un restaurant côté plateforme (super-admin). Pas de données internes. */
export interface PlatformRestaurant {
  id: ID;
  name: string;
  slug: string;
  type: "restaurant" | "fast-food" | "maquis" | "cafe";
  city: string;
  ownerName: string;
  ownerPhone: string;
  ownerEmail: string;
  subscription: Subscription;
  monthlyRevenue: number; // CA traité sur SERVIO ce mois (FCFA)
  ordersThisMonth: number;
  usersCount: number;
  createdAt: string;
  lastActiveAt: string;
}

export interface PlatformUser {
  id: ID;
  name: string;
  email: string;
  phone: string;
  role: Role;
  restaurantId?: ID;
  restaurantName?: string;
  active: boolean;
  lastSeenAt: string;
  createdAt: string;
}

/* ------------------------------------------------------------------ */
/* Statistiques                                                       */
/* ------------------------------------------------------------------ */

export interface DailySales {
  date: string; // YYYY-MM-DD
  revenue: number;
  orders: number;
  byChannel: Record<OrderChannel, number>; // nb de commandes
}

export interface DishSales {
  dishId: ID;
  name: string;
  quantity: number;
  revenue: number;
}

export interface SalesReport {
  from: string;
  to: string;
  revenue: number;
  orders: number;
  averageTicket: number;
  previousRevenue: number;
  previousOrders: number;
  days: DailySales[];
  topDishes: DishSales[];
  byPayment: Record<PaymentMethod, number>; // montants
  byHour: { hour: number; revenue: number; orders: number }[];
}
