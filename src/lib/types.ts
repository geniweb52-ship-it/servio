// Types partagés — calqués sur le futur schéma Prisma / API NestJS.

export type ID = string;

export interface Restaurant {
  id: ID;
  name: string;
  slug: string; // lien public : /r/{slug}
  tagline: string;
  phone: string;
  address: string;
  logoColor: string;
  acceptsTakeaway: boolean;
  acceptsDelivery: boolean;
  deliveryFee: number;
  minDeliveryOrder: number;
  openingHours: string;
  isOpen: boolean;
}

/** Unité de stock définie librement par le gérant : « portion frites », « canette Coca »… */
export interface StockItem {
  id: ID;
  name: string;
  unit: string; // portion, pièce, canette, bouteille…
  quantity: number;
  alertThreshold: number;
  unitCost: number; // coût d'achat d'une unité (FCFA)
  category: string; // Accompagnements, Viandes, Boissons…
}

export type MovementType = "entree" | "sortie" | "vente" | "ajustement";

export interface StockMovement {
  id: ID;
  stockItemId: ID;
  type: MovementType;
  quantity: number; // positif = entrée, négatif = sortie
  reason?: string;
  orderNumber?: number;
  createdAt: string;
}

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
  image?: string; // data URL ou URL distante
  recipe: RecipeLine[];
  active: boolean;
  popular?: boolean;
}

export interface Table {
  id: ID;
  name: string;
  zone: string;
  seats: number;
}

export type OrderChannel = "table" | "emporter" | "livraison";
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
  createdAt: string;
  updatedAt: string;
}
