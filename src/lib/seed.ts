import type { Dish, MenuCategory, Order, Restaurant, StockItem, StockMovement, Table } from "./types";

export const seedRestaurant: Restaurant = {
  id: "rest_1",
  name: "Chez Fatou",
  slug: "chez-fatou",
  tagline: "Burgers, chawarmas & plats du jour",
  phone: "77 000 00 00",
  address: "Ouakam, Dakar",
  logoColor: "#ff5b1f",
  acceptsTakeaway: true,
  acceptsDelivery: true,
  deliveryFee: 1000,
  minDeliveryOrder: 3000,
  openingHours: "11h – 23h, 7j/7",
  isOpen: true,
};

export const seedStock: StockItem[] = [
  { id: "s_pain", name: "Pain burger", unit: "pièce", quantity: 64, alertThreshold: 20, unitCost: 150, category: "Pains" },
  { id: "s_galette", name: "Galette chawarma", unit: "pièce", quantity: 40, alertThreshold: 15, unitCost: 100, category: "Pains" },
  { id: "s_steak", name: "Steak haché", unit: "pièce", quantity: 38, alertThreshold: 15, unitCost: 600, category: "Viandes" },
  { id: "s_poulet", name: "Portion poulet", unit: "portion", quantity: 12, alertThreshold: 15, unitCost: 700, category: "Viandes" },
  { id: "s_viande", name: "Portion viande chawarma", unit: "portion", quantity: 25, alertThreshold: 10, unitCost: 650, category: "Viandes" },
  { id: "s_poisson", name: "Portion poisson", unit: "portion", quantity: 9, alertThreshold: 8, unitCost: 900, category: "Viandes" },
  { id: "s_fromage", name: "Portion fromage", unit: "portion", quantity: 55, alertThreshold: 20, unitCost: 150, category: "Garnitures" },
  { id: "s_salade", name: "Portion crudités", unit: "portion", quantity: 30, alertThreshold: 10, unitCost: 100, category: "Garnitures" },
  { id: "s_frites", name: "Portion frites", unit: "portion", quantity: 80, alertThreshold: 25, unitCost: 250, category: "Accompagnements" },
  { id: "s_riz", name: "Portion riz", unit: "portion", quantity: 22, alertThreshold: 10, unitCost: 300, category: "Accompagnements" },
  { id: "s_attieke", name: "Portion attiéké", unit: "portion", quantity: 4, alertThreshold: 8, unitCost: 250, category: "Accompagnements" },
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

export const seedDishes: Dish[] = [
  {
    id: "d_burger", name: "Burger classique", categoryId: "c_burgers", price: 2500, active: true,
    description: "Steak haché, crudités, sauce maison, servi avec frites.",
    recipe: [{ stockItemId: "s_pain", quantity: 1 }, { stockItemId: "s_steak", quantity: 1 }, { stockItemId: "s_salade", quantity: 1 }, { stockItemId: "s_frites", quantity: 1 }],
  },
  {
    id: "d_cheese", name: "Cheeseburger", categoryId: "c_burgers", price: 3000, active: true, popular: true,
    description: "Steak haché, fromage fondu, crudités, frites.",
    recipe: [{ stockItemId: "s_pain", quantity: 1 }, { stockItemId: "s_steak", quantity: 1 }, { stockItemId: "s_fromage", quantity: 1 }, { stockItemId: "s_salade", quantity: 1 }, { stockItemId: "s_frites", quantity: 1 }],
  },
  {
    id: "d_double", name: "Double cheese", categoryId: "c_burgers", price: 4000, active: true,
    description: "Deux steaks, double fromage, frites.",
    recipe: [{ stockItemId: "s_pain", quantity: 1 }, { stockItemId: "s_steak", quantity: 2 }, { stockItemId: "s_fromage", quantity: 2 }, { stockItemId: "s_frites", quantity: 1 }],
  },
  {
    id: "d_chaw_poulet", name: "Chawarma poulet", categoryId: "c_chawarma", price: 2000, active: true, popular: true,
    description: "Galette, poulet mariné, crudités, frites à l'intérieur.",
    recipe: [{ stockItemId: "s_galette", quantity: 1 }, { stockItemId: "s_poulet", quantity: 1 }, { stockItemId: "s_salade", quantity: 1 }, { stockItemId: "s_frites", quantity: 1 }],
  },
  {
    id: "d_chaw_viande", name: "Chawarma viande", categoryId: "c_chawarma", price: 2500, active: true,
    description: "Galette, viande grillée, crudités, sauce blanche.",
    recipe: [{ stockItemId: "s_galette", quantity: 1 }, { stockItemId: "s_viande", quantity: 1 }, { stockItemId: "s_salade", quantity: 1 }],
  },
  {
    id: "d_poulet_frites", name: "Poulet braisé & frites", categoryId: "c_plats", price: 3500, active: true, popular: true,
    description: "Poulet braisé au feu de bois, frites et crudités.",
    recipe: [{ stockItemId: "s_poulet", quantity: 2 }, { stockItemId: "s_frites", quantity: 1 }, { stockItemId: "s_salade", quantity: 1 }],
  },
  {
    id: "d_thieb", name: "Riz au poisson", categoryId: "c_plats", price: 3000, active: true,
    description: "Plat du jour : riz, poisson et légumes.",
    recipe: [{ stockItemId: "s_riz", quantity: 1 }, { stockItemId: "s_poisson", quantity: 1 }],
  },
  {
    id: "d_attieke", name: "Attiéké poisson", categoryId: "c_plats", price: 3500, active: true,
    description: "Attiéké, poisson braisé, oignons et piment.",
    recipe: [{ stockItemId: "s_attieke", quantity: 1 }, { stockItemId: "s_poisson", quantity: 1 }],
  },
  {
    id: "d_frites", name: "Portion de frites", categoryId: "c_extras", price: 1000, active: true,
    description: "Frites maison croustillantes.",
    recipe: [{ stockItemId: "s_frites", quantity: 1 }],
  },
  { id: "d_coca", name: "Coca-Cola 33cl", categoryId: "c_boissons", price: 700, active: true, description: "Canette bien fraîche.", recipe: [{ stockItemId: "s_coca", quantity: 1 }] },
  { id: "d_eau", name: "Eau 50cl", categoryId: "c_boissons", price: 500, active: true, description: "Eau minérale.", recipe: [{ stockItemId: "s_eau", quantity: 1 }] },
  { id: "d_bissap", name: "Jus de bissap", categoryId: "c_boissons", price: 700, active: true, description: "Fait maison.", recipe: [{ stockItemId: "s_bissap", quantity: 1 }] },
  { id: "d_bouye", name: "Jus de bouye", categoryId: "c_boissons", price: 800, active: true, description: "Fait maison.", recipe: [{ stockItemId: "s_bouye", quantity: 1 }] },
];

export const seedTables: Table[] = [
  { id: "t_1", name: "Table 1", zone: "Salle", seats: 4 },
  { id: "t_2", name: "Table 2", zone: "Salle", seats: 4 },
  { id: "t_3", name: "Table 3", zone: "Salle", seats: 2 },
  { id: "t_4", name: "Table 4", zone: "Salle", seats: 6 },
  { id: "t_5", name: "Terrasse 1", zone: "Terrasse", seats: 4 },
  { id: "t_6", name: "Terrasse 2", zone: "Terrasse", seats: 4 },
];

function minutesAgo(m: number) {
  return new Date(Date.now() - m * 60_000).toISOString();
}

export function buildSeedOrders(): Order[] {
  const mk = (o: Partial<Order> & Pick<Order, "number" | "channel" | "items" | "status">, ago: number): Order => {
    const subtotal = o.items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
    const deliveryFee = o.channel === "livraison" ? 1000 : 0;
    return {
      id: `o_seed_${o.number}`,
      paid: o.status === "terminee",
      subtotal,
      deliveryFee,
      total: subtotal + deliveryFee,
      createdAt: minutesAgo(ago),
      updatedAt: minutesAgo(ago),
      ...o,
    } as Order;
  };
  return [
    mk({ number: 1041, channel: "table", tableId: "t_2", tableName: "Table 2", status: "nouvelle",
      items: [{ dishId: "d_cheese", name: "Cheeseburger", unitPrice: 3000, quantity: 2 }, { dishId: "d_coca", name: "Coca-Cola 33cl", unitPrice: 700, quantity: 2 }] }, 2),
    mk({ number: 1040, channel: "livraison", customerName: "Awa Ndiaye", customerPhone: "78 123 45 67", deliveryAddress: "Mermoz, villa 12", status: "preparation",
      items: [{ dishId: "d_poulet_frites", name: "Poulet braisé & frites", unitPrice: 3500, quantity: 1 }, { dishId: "d_bissap", name: "Jus de bissap", unitPrice: 700, quantity: 1 }] }, 9),
    mk({ number: 1039, channel: "emporter", customerName: "Moussa", customerPhone: "76 555 22 11", status: "prete",
      items: [{ dishId: "d_chaw_poulet", name: "Chawarma poulet", unitPrice: 2000, quantity: 3 }] }, 16),
    mk({ number: 1038, channel: "table", tableId: "t_5", tableName: "Terrasse 1", status: "terminee", paymentMethod: "wave",
      items: [{ dishId: "d_thieb", name: "Riz au poisson", unitPrice: 3000, quantity: 2 }, { dishId: "d_eau", name: "Eau 50cl", unitPrice: 500, quantity: 2 }] }, 48),
    mk({ number: 1037, channel: "table", tableId: "t_1", tableName: "Table 1", status: "terminee", paymentMethod: "especes",
      items: [{ dishId: "d_double", name: "Double cheese", unitPrice: 4000, quantity: 1 }, { dishId: "d_burger", name: "Burger classique", unitPrice: 2500, quantity: 1 }, { dishId: "d_coca", name: "Coca-Cola 33cl", unitPrice: 700, quantity: 2 }] }, 95),
    mk({ number: 1036, channel: "livraison", customerName: "Ibrahima", customerPhone: "77 222 33 44", deliveryAddress: "Ngor, près de la plage", status: "terminee", paymentMethod: "orange_money",
      items: [{ dishId: "d_chaw_viande", name: "Chawarma viande", unitPrice: 2500, quantity: 2 }, { dishId: "d_frites", name: "Portion de frites", unitPrice: 1000, quantity: 1 }] }, 140),
  ];
}

export function buildSeedMovements(): StockMovement[] {
  return [
    { id: "m_1", stockItemId: "s_frites", type: "entree", quantity: 100, reason: "Livraison fournisseur", createdAt: minutesAgo(600) },
    { id: "m_2", stockItemId: "s_coca", type: "entree", quantity: 48, reason: "Achat grossiste", createdAt: minutesAgo(540) },
    { id: "m_3", stockItemId: "s_bouye", type: "sortie", quantity: -2, reason: "Bouteilles cassées", createdAt: minutesAgo(300) },
  ];
}
