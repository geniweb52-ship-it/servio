/**
 * DONNÉES DE DÉMONSTRATION — plateforme All-In-Tech (espace super-admin).
 * Chaque restaurant est un tenant isolé : le super-admin ne voit que des
 * indicateurs agrégés, jamais le détail des commandes ou du stock.
 */
import type { Invoice, Plan, PlatformRestaurant, PlatformUser, SubscriptionStatus } from "@/lib/types";
import { PLAN_CATALOG, TRIAL_DAYS } from "@/lib/catalog";
import { daysAgo, daysAhead, minutesAgo, rng } from "./seed";

export const seedPlans: Plan[] = PLAN_CATALOG;

const raw: [string, PlatformRestaurant["type"], string, string, string, "essentiel" | "pro" | "business", SubscriptionStatus, number][] = [
  ["Chez Fatou", "fast-food", "Dakar", "Fatou Diop", "77 000 00 00", "pro", "actif", 132],
  ["Le Délice Sénégalais", "restaurant", "Dakar", "Moussa Diallo", "77 512 44 10", "business", "actif", 310],
  ["Fast Food Dakar", "fast-food", "Dakar", "Aliou Ndiaye", "78 221 09 87", "pro", "actif", 205],
  ["Maquis Chez Tantie", "maquis", "Thiès", "Adja Mbaye", "76 900 12 34", "essentiel", "impaye", 88],
  ["Le Baobab Grill", "restaurant", "Saly", "Jean-Pierre Mendy", "77 340 55 66", "business", "actif", 260],
  ["Burger Station", "fast-food", "Dakar", "Serigne Fall", "70 450 11 22", "pro", "essai", 1],
  ["Dibiterie Keur Mbaye", "maquis", "Rufisque", "Mbaye Seck", "77 880 66 44", "essentiel", "actif", 150],
  ["Café Touba Express", "cafe", "Touba", "Modou Lo", "78 600 70 80", "essentiel", "suspendu", 190],
  ["La Teranga", "restaurant", "Saint-Louis", "Coumba Sall", "77 123 98 76", "pro", "actif", 175],
  ["Chawarma House", "fast-food", "Dakar", "Rami Haddad", "76 777 88 99", "pro", "actif", 64],
  ["Le Petit Ziguinchor", "restaurant", "Ziguinchor", "Fatou Badji", "77 765 43 21", "essentiel", "essai", 2],
  ["Thiéboudienne & Co", "restaurant", "Dakar", "Ndèye Gaye", "78 432 10 98", "business", "actif", 400],
];

export const seedPlatformRestaurants: PlatformRestaurant[] = raw.map(([name, type, city, owner, phone, planId, status, age], i) => {
  const r = rng(1000 + i);
  const scale = planId === "business" ? 2.6 : planId === "pro" ? 1.4 : 0.6;
  const active = status === "actif" || status === "essai";
  return {
    id: i === 0 ? "rest_1" : `rest_${i + 1}`,
    name, type, city,
    slug: name.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
    ownerName: owner, ownerPhone: phone,
    ownerEmail: `${owner.split(" ")[0].toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")}@${name.toLowerCase().replace(/[^a-z]/g, "").slice(0, 12)}.sn`,
    subscription: {
      planId, status, cycle: r() < 0.3 ? "annuel" : "mensuel",
      startedAt: daysAgo(age),
      renewsAt: status === "essai" ? daysAhead(TRIAL_DAYS - age) : status === "impaye" ? daysAgo(6) : daysAhead(Math.floor(r() * 28) + 2),
    },
    monthlyRevenue: active ? Math.round((3_200_000 * scale * (0.7 + r() * 0.6)) / 1000) * 1000 : 0,
    ordersThisMonth: active ? Math.round(800 * scale * (0.7 + r() * 0.6)) : 0,
    usersCount: Math.max(1, Math.round(3 * scale + r() * 3)),
    createdAt: daysAgo(age),
    lastActiveAt: active ? minutesAgo(Math.floor(r() * 240)) : daysAgo(Math.floor(r() * 30) + 5),
  };
});

export const seedPlatformUsers: PlatformUser[] = [
  { id: "pu_1", name: "Admin All-In-Tech", email: "admin@allintech.sn", phone: "77 999 00 00", role: "super_admin", active: true, lastSeenAt: minutesAgo(0), createdAt: daysAgo(420) },
  { id: "pu_2", name: "Khadija Sy", email: "khadija@allintech.sn", phone: "77 999 00 01", role: "super_admin", active: true, lastSeenAt: minutesAgo(45), createdAt: daysAgo(300) },
  ...seedPlatformRestaurants.flatMap((rest, i): PlatformUser[] => {
    const base = { restaurantId: rest.id, restaurantName: rest.name, createdAt: rest.createdAt };
    const list: PlatformUser[] = [
      { ...base, id: `pu_g${i}`, name: rest.ownerName, email: rest.ownerEmail, phone: rest.ownerPhone, role: "gerant", active: rest.subscription.status !== "suspendu", lastSeenAt: rest.lastActiveAt },
    ];
    if (i % 2 === 0) list.push({ ...base, id: `pu_c${i}`, name: ["Aminata Fall", "Ousmane Kane", "Bineta Diouf", "Lamine Cissé", "Rokhaya Ndao", "Babacar Thiam"][i % 6], email: `caisse${i}@${rest.slug.slice(0, 10)}.sn`, phone: `76 10${i} 20 30`, role: "caissier", active: true, lastSeenAt: minutesAgo(30 + i * 7) });
    if (i % 3 === 0) list.push({ ...base, id: `pu_k${i}`, name: ["Cheikh Ndiaye", "Assane Faye", "Saliou Diagne", "Malick Wade"][i % 4], email: `cuisine${i}@${rest.slug.slice(0, 10)}.sn`, phone: `70 20${i} 30 40`, role: "cuisine", active: true, lastSeenAt: minutesAgo(10 + i * 5) });
    if (i % 4 === 1) list.push({ ...base, id: `pu_m${i}`, name: ["Mamadou Sarr", "Aïssatou Diallo", "Ibou Ka"][i % 3], email: `manager${i}@${rest.slug.slice(0, 10)}.sn`, phone: `78 30${i} 40 50`, role: "manager", active: true, lastSeenAt: minutesAgo(90 + i) });
    return list;
  }),
];

export function buildInvoices(): Invoice[] {
  const out: Invoice[] = [];
  let n = 2412;
  for (let month = 0; month < 4; month++) {
    seedPlatformRestaurants.forEach((rest, i) => {
      if (rest.subscription.status === "essai") return;
      if (new Date(rest.createdAt).getTime() > Date.now() - month * 30 * 86_400_000) return;
      const plan = seedPlans.find((p) => p.id === rest.subscription.planId)!;
      const r = rng(5000 + month * 100 + i);
      const late = month === 0 && (rest.subscription.status === "impaye" || rest.subscription.status === "suspendu");
      const pending = month === 0 && !late && r() < 0.2;
      out.push({
        id: `inv_${n}`,
        number: `SRV-${new Date(Date.now() - month * 30 * 86_400_000).getFullYear()}-${n--}`,
        restaurantId: rest.id,
        restaurantName: rest.name,
        planId: plan.id,
        amount: plan.monthlyPrice,
        status: late ? "en_retard" : pending ? "en_attente" : "payee",
        method: late || pending ? undefined : (["wave", "orange_money", "especes", "wave"] as const)[Math.floor(r() * 4)],
        issuedAt: daysAgo(month * 30 + Math.floor(r() * 5)),
        paidAt: late || pending ? undefined : daysAgo(month * 30 + Math.floor(r() * 3)),
      });
    });
  }
  return out;
}

/** MRR des 12 derniers mois (démo). */
export function buildMrrHistory() {
  const months = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
  const now = new Date();
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1);
    const restaurants = Math.max(2, Math.round(2 + i * 0.85));
    return { label: months[d.getMonth()], mrr: Math.round(restaurants * 31_500 + i * 4_000), restaurants };
  });
}
