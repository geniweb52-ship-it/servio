/**
 * DONNÉES DE DÉMONSTRATION — restaurant « Chez Fatou » (Ouakam, Dakar).
 * Utilisées uniquement quand NEXT_PUBLIC_DATA_SOURCE=mock. Montants en FCFA.
 */
import type {
  Dish, MenuCategory, Order, OrderChannel, OrderItem, PaymentMethod, Restaurant, StaffMember, StockItem, StockMovement, Subscription, Table,
} from "@/lib/types";

export const seedRestaurant: Restaurant = {
  id: "rest_1",
  name: "Chez Fatou",
  slug: "chez-fatou",
  tagline: "Burgers, chawarmas & plats du jour",
  phone: "77 000 00 00",
  address: "Route de Ouakam, près de la mosquée",
  city: "Dakar",
  logoColor: "#ff851b",
  acceptsTakeaway: true,
  acceptsDelivery: true,
  deliveryFee: 1000,
  minDeliveryOrder: 3000,
  openingHours: "11h – 23h, 7j/7",
  isOpen: true,
  managerCanManageTables: true,
  lateAfterMinutes: 20,
};

export const seedSubscription: Subscription = {
  planId: "pro",
  status: "actif",
  cycle: "mensuel",
  startedAt: daysAgo(132),
  renewsAt: daysAhead(18),
};

export const seedTeam: StaffMember[] = [
  { id: "u_gerant", name: "Fatou Diop", email: "gerant@chezfatou.sn", phone: "77 000 00 00", role: "gerant", active: true, lastSeenAt: minutesAgo(1), createdAt: daysAgo(132) },
  { id: "u_manager", name: "Mamadou Sarr", email: "mamadou@chezfatou.sn", phone: "77 411 22 33", role: "manager", active: true, lastSeenAt: minutesAgo(14), createdAt: daysAgo(120) },
  { id: "u_caisse", name: "Aminata Fall", email: "caisse@chezfatou.sn", phone: "76 234 56 78", role: "caissier", active: true, lastSeenAt: minutesAgo(3), createdAt: daysAgo(98) },
  { id: "u_caisse2", name: "Ousmane Ba", email: "ousmane@chezfatou.sn", phone: "78 345 67 89", role: "caissier", active: false, lastSeenAt: daysAgo(12), createdAt: daysAgo(80) },
  { id: "u_cuisine", name: "Cheikh Ndiaye", email: "cuisine@chezfatou.sn", phone: "70 987 65 43", role: "cuisine", active: true, lastSeenAt: minutesAgo(1), createdAt: daysAgo(110) },
];

export const seedStock: StockItem[] = [
  { id: "s_pain", name: "Pain burger", unit: "pièce", quantity: 64, alertThreshold: 20, unitCost: 150, category: "Pains" },
  { id: "s_galette", name: "Galette chawarma", unit: "pièce", quantity: 40, alertThreshold: 15, unitCost: 100, category: "Pains" },
  { id: "s_steak", name: "Steak haché", unit: "pièce", quantity: 38, alertThreshold: 15, unitCost: 600, category: "Viandes" },
  { id: "s_poulet", name: "Portion poulet", unit: "portion", quantity: 12, alertThreshold: 15, unitCost: 700, category: "Viandes" },
  { id: "s_viande", name: "Portion viande chawarma", unit: "portion", quantity: 25, alertThreshold: 10, unitCost: 650, category: "Viandes" },
  { id: "s_poisson", name: "Portion poisson", unit: "portion", quantity: 9, alertThreshold: 8, unitCost: 900, category: "Viandes" },
  { id: "s_fromage", name: "Portion fromage", unit: "portion", quantity: 55, alertThreshold: 20, unitCost: 150, category: "Garnitures" },
  { id: "s_salade", name: "Portion crudités", unit: "portion", quantity: 30, alertThreshold: 10, unitCost: 100, category: "Garnitures" },
  { id: "s_oignon", name: "Oignons", unit: "kg", quantity: 6.5, alertThreshold: 3, unitCost: 600, category: "Garnitures" },
  { id: "s_frites", name: "Portion frites", unit: "portion", quantity: 80, alertThreshold: 25, unitCost: 250, category: "Accompagnements" },
  { id: "s_riz", name: "Portion riz", unit: "portion", quantity: 22, alertThreshold: 10, unitCost: 300, category: "Accompagnements" },
  { id: "s_attieke", name: "Portion attiéké", unit: "portion", quantity: 4, alertThreshold: 8, unitCost: 250, category: "Accompagnements" },
  { id: "s_huile", name: "Huile de friture", unit: "litre", quantity: 2.4, alertThreshold: 3, unitCost: 1400, category: "Épicerie" },
  { id: "s_sauce", name: "Sauce maison", unit: "sachet", quantity: 70, alertThreshold: 20, unitCost: 50, category: "Épicerie" },
  { id: "s_coca", name: "Canette Coca", unit: "canette", quantity: 48, alertThreshold: 24, unitCost: 350, category: "Boissons" },
  { id: "s_eau", name: "Bouteille d'eau 50cl", unit: "bouteille", quantity: 60, alertThreshold: 24, unitCost: 200, category: "Boissons" },
  { id: "s_bissap", name: "Jus bissap", unit: "bouteille", quantity: 18, alertThreshold: 10, unitCost: 300, category: "Boissons" },
  { id: "s_bouye", name: "Jus bouye", unit: "bouteille", quantity: 0, alertThreshold: 10, unitCost: 350, category: "Boissons" },
];

export const seedCategories: MenuCategory[] = [
  { id: "c_burgers", name: "Burgers", position: 0 },
  { id: "c_chawarma", name: "Chawarmas", position: 1 },
  { id: "c_plats", name: "Plats", position: 2 },
  { id: "c_extras", name: "Accompagnements", position: 3 },
  { id: "c_boissons", name: "Boissons", position: 4 },
];

const img = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=640&q=70`;

export const seedDishes: Dish[] = [
  {
    id: "d_burger", name: "Burger classique", categoryId: "c_burgers", price: 2500, active: true,
    image: img("photo-1568901346375-23c9450c58cd"),
    description: "Steak haché, crudités, sauce maison, servi avec frites.",
    recipe: [{ stockItemId: "s_pain", quantity: 1 }, { stockItemId: "s_steak", quantity: 1 }, { stockItemId: "s_salade", quantity: 1 }, { stockItemId: "s_frites", quantity: 1 }, { stockItemId: "s_sauce", quantity: 1 }],
  },
  {
    id: "d_cheese", name: "Cheeseburger", categoryId: "c_burgers", price: 3000, active: true, popular: true,
    image: img("photo-1550547660-d9450f859349"),
    description: "Steak haché, fromage fondu, crudités, frites.",
    recipe: [{ stockItemId: "s_pain", quantity: 1 }, { stockItemId: "s_steak", quantity: 1 }, { stockItemId: "s_fromage", quantity: 1 }, { stockItemId: "s_salade", quantity: 1 }, { stockItemId: "s_frites", quantity: 1 }],
  },
  {
    id: "d_double", name: "Double cheese", categoryId: "c_burgers", price: 4000, active: true,
    image: img("photo-1553979459-d2229ba7433b"),
    description: "Deux steaks, double fromage, frites.",
    recipe: [{ stockItemId: "s_pain", quantity: 1 }, { stockItemId: "s_steak", quantity: 2 }, { stockItemId: "s_fromage", quantity: 2 }, { stockItemId: "s_frites", quantity: 1 }],
  },
  {
    id: "d_chaw_poulet", name: "Chawarma poulet", categoryId: "c_chawarma", price: 2000, active: true, popular: true,
    image: img("photo-1529006557810-274b9b2fc783"),
    description: "Galette, poulet mariné, crudités, frites à l'intérieur.",
    recipe: [{ stockItemId: "s_galette", quantity: 1 }, { stockItemId: "s_poulet", quantity: 1 }, { stockItemId: "s_salade", quantity: 1 }, { stockItemId: "s_frites", quantity: 1 }],
  },
  {
    id: "d_chaw_viande", name: "Chawarma viande", categoryId: "c_chawarma", price: 2500, active: true,
    image: img("photo-1561651823-34feb02250e4"),
    description: "Galette, viande grillée, crudités, sauce blanche.",
    recipe: [{ stockItemId: "s_galette", quantity: 1 }, { stockItemId: "s_viande", quantity: 1 }, { stockItemId: "s_salade", quantity: 1 }, { stockItemId: "s_sauce", quantity: 1 }],
  },
  {
    id: "d_poulet_frites", name: "Poulet braisé & frites", categoryId: "c_plats", price: 3500, active: true, popular: true,
    image: img("photo-1598103442097-8b74394b95c6"),
    description: "Poulet braisé au feu de bois, frites et crudités.",
    recipe: [{ stockItemId: "s_poulet", quantity: 2 }, { stockItemId: "s_frites", quantity: 1 }, { stockItemId: "s_salade", quantity: 1 }],
  },
  {
    id: "d_thieb", name: "Riz au poisson", categoryId: "c_plats", price: 3000, active: true,
    image: img("photo-1604908176997-125f25cc6f3d"),
    description: "Plat du jour : riz, poisson et légumes.",
    recipe: [{ stockItemId: "s_riz", quantity: 1 }, { stockItemId: "s_poisson", quantity: 1 }, { stockItemId: "s_oignon", quantity: 0.05 }],
  },
  {
    id: "d_attieke", name: "Attiéké poisson", categoryId: "c_plats", price: 3500, active: true,
    image: img("photo-1519708227418-c8fd9a32b7a2"),
    description: "Attiéké, poisson braisé, oignons et piment.",
    recipe: [{ stockItemId: "s_attieke", quantity: 1 }, { stockItemId: "s_poisson", quantity: 1 }, { stockItemId: "s_oignon", quantity: 0.08 }],
  },
  {
    id: "d_frites", name: "Portion de frites", categoryId: "c_extras", price: 1000, active: true,
    image: img("photo-1573080496219-bb080dd4f877"),
    description: "Frites maison croustillantes.",
    recipe: [{ stockItemId: "s_frites", quantity: 1 }, { stockItemId: "s_huile", quantity: 0.02 }],
  },
  { id: "d_coca", name: "Coca-Cola 33cl", categoryId: "c_boissons", price: 700, active: true, description: "Canette bien fraîche.", image: img("photo-1554866585-cd94860890b7"), recipe: [{ stockItemId: "s_coca", quantity: 1 }] },
  { id: "d_eau", name: "Eau 50cl", categoryId: "c_boissons", price: 500, active: true, description: "Eau minérale.", recipe: [{ stockItemId: "s_eau", quantity: 1 }] },
  { id: "d_bissap", name: "Jus de bissap", categoryId: "c_boissons", price: 700, active: true, description: "Fait maison, servi bien frais.", image: img("photo-1546171753-97d7676e4602"), recipe: [{ stockItemId: "s_bissap", quantity: 1 }] },
  { id: "d_bouye", name: "Jus de bouye", categoryId: "c_boissons", price: 800, active: true, description: "Fait maison.", recipe: [{ stockItemId: "s_bouye", quantity: 1 }] },
];

export const seedTables: Table[] = [
  { id: "t_1", name: "Table 1", zone: "Salle", seats: 4 },
  { id: "t_2", name: "Table 2", zone: "Salle", seats: 4 },
  { id: "t_3", name: "Table 3", zone: "Salle", seats: 2 },
  { id: "t_4", name: "Table 4", zone: "Salle", seats: 6 },
  { id: "t_7", name: "Table 5", zone: "Salle", seats: 4 },
  { id: "t_5", name: "Terrasse 1", zone: "Terrasse", seats: 4 },
  { id: "t_6", name: "Terrasse 2", zone: "Terrasse", seats: 4 },
  { id: "t_8", name: "Terrasse 3", zone: "Terrasse", seats: 2 },
];

/* ------------------------------------------------------------------ */
/* Générateur déterministe                                            */
/* ------------------------------------------------------------------ */

export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Popularité relative des plats (sert aussi à l'historique des rapports). */
export const dishWeights: Record<string, number> = {
  d_cheese: 16, d_chaw_poulet: 15, d_poulet_frites: 12, d_burger: 9, d_chaw_viande: 8, d_double: 6, d_thieb: 7, d_attieke: 4,
  d_frites: 6, d_coca: 14, d_eau: 8, d_bissap: 9, d_bouye: 3,
};

const customers = [
  ["Awa Ndiaye", "78 123 45 67", "Mermoz, villa 12"], ["Moussa Diallo", "76 555 22 11", "Ouakam, cité Avion"], ["Ibrahima Sow", "77 222 33 44", "Ngor, près de la plage"],
  ["Khady Faye", "70 111 22 33", "Yoff, rue 10"], ["Pape Gueye", "77 654 32 10", "Sacré-Cœur 3, villa 8742"], ["Mariama Ba", "78 909 87 65", "Point E, rue de Kaolack"],
] as const;

function pickDish(r: () => number) {
  const entries = Object.entries(dishWeights);
  const total = entries.reduce((s, [, w]) => s + w, 0);
  let x = r() * total;
  for (const [id, w] of entries) { x -= w; if (x <= 0) return id; }
  return entries[0][0];
}

function buildItems(r: () => number): OrderItem[] {
  const n = 1 + Math.floor(r() * 3);
  const items: OrderItem[] = [];
  for (let i = 0; i < n; i++) {
    const id = pickDish(r);
    const d = seedDishes.find((x) => x.id === id)!;
    const existing = items.find((x) => x.dishId === id);
    if (existing) existing.quantity += 1;
    else items.push({ dishId: id, name: d.name, unitPrice: d.price, quantity: 1 + (r() < 0.25 ? 1 : 0) });
  }
  return items;
}

/** Commandes du jour : un service réaliste depuis 11h jusqu'à maintenant. */
export function buildSeedOrders(): Order[] {
  const now = new Date();
  const r = rng(Number(`${now.getFullYear()}${now.getMonth()}${now.getDate()}`));
  const opening = new Date(now); opening.setHours(11, 0, 0, 0);
  let span = Math.floor((now.getTime() - opening.getTime()) / 60_000);
  if (span < 180) span = 180; // avant l'ouverture : on simule les 3 dernières heures
  const count = Math.min(34, Math.max(14, Math.floor(span / 18)));
  const orders: Order[] = [];
  const statuses = ["nouvelle", "nouvelle", "preparation", "preparation", "preparation", "prete", "prete"] as const;
  const channels: OrderChannel[] = ["table", "table", "table", "comptoir", "emporter", "emporter", "livraison", "livraison"];
  const payments: PaymentMethod[] = ["especes", "especes", "wave", "wave", "orange_money", "carte"];

  for (let i = 0; i < count; i++) {
    // les 7 plus récentes sont en cours, avec des âges variés
    const recent = i < statuses.length;
    const ago = recent ? [1, 4, 6, 11, 23, 15, 19][i] : 26 + Math.floor(((i - statuses.length) / (count - statuses.length)) * (span - 30));
    const channel = channels[Math.floor(r() * channels.length)];
    const items = buildItems(r);
    const subtotal = items.reduce((s, it) => s + it.unitPrice * it.quantity, 0);
    const deliveryFee = channel === "livraison" ? 1000 : 0;
    const c = customers[Math.floor(r() * customers.length)];
    const tableIdx = Math.floor(r() * seedTables.length);
    const status = recent ? statuses[i] : r() < 0.04 ? "annulee" : "terminee";
    const paid = status === "terminee" || (status === "prete" && r() < 0.4);
    const created = minutesAgo(ago);
    orders.push({
      id: `o_seed_${1100 - i}`,
      number: 1100 - i,
      channel,
      tableId: channel === "table" ? seedTables[tableIdx].id : undefined,
      tableName: channel === "table" ? seedTables[tableIdx].name : undefined,
      customerName: channel === "emporter" || channel === "livraison" ? c[0] : undefined,
      customerPhone: channel === "emporter" || channel === "livraison" ? c[1] : undefined,
      deliveryAddress: channel === "livraison" ? c[2] : undefined,
      note: i === 1 ? "Sans piment s'il vous plaît" : i === 4 ? "Client pressé" : undefined,
      items: i === 0 ? items.map((it, k) => (k === 0 ? { ...it, note: "Bien cuit" } : it)) : items,
      subtotal,
      deliveryFee,
      total: subtotal + deliveryFee,
      status,
      paid,
      paymentMethod: paid ? payments[Math.floor(r() * payments.length)] : undefined,
      acceptedAt: status !== "nouvelle" ? minutesAgo(Math.max(0, ago - 2)) : undefined,
      createdAt: created,
      updatedAt: created,
    });
  }
  return orders;
}

export function buildSeedMovements(): StockMovement[] {
  return [
    { id: "m_1", stockItemId: "s_frites", type: "entree", quantity: 100, reason: "Livraison fournisseur", userName: "Mamadou Sarr", createdAt: minutesAgo(600) },
    { id: "m_2", stockItemId: "s_coca", type: "entree", quantity: 48, reason: "Achat grossiste", userName: "Fatou Diop", createdAt: minutesAgo(540) },
    { id: "m_3", stockItemId: "s_oignon", type: "entree", quantity: 10, reason: "Marché Castors", userName: "Mamadou Sarr", createdAt: minutesAgo(520) },
    { id: "m_4", stockItemId: "s_bouye", type: "sortie", quantity: -2, reason: "Bouteilles cassées", userName: "Mamadou Sarr", createdAt: minutesAgo(300) },
    { id: "m_5", stockItemId: "s_poulet", type: "ajustement", quantity: -3, reason: "Inventaire du matin", userName: "Fatou Diop", createdAt: minutesAgo(700) },
    { id: "m_6", stockItemId: "s_huile", type: "sortie", quantity: -5, reason: "Vidange friteuse", userName: "Cheikh Ndiaye", createdAt: minutesAgo(1500) },
    { id: "m_7", stockItemId: "s_pain", type: "entree", quantity: 80, reason: "Boulangerie", userName: "Mamadou Sarr", createdAt: minutesAgo(1600) },
  ];
}

export function minutesAgo(m: number) {
  return new Date(Date.now() - m * 60_000).toISOString();
}
export function daysAgo(d: number) {
  return new Date(Date.now() - d * 86_400_000).toISOString();
}
export function daysAhead(d: number) {
  return new Date(Date.now() + d * 86_400_000).toISOString();
}
