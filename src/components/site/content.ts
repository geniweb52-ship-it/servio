/**
 * Contenu éditorial du site vitrine SERVIO.
 * Aucun chiffre commercial inventé : uniquement ce que fait réellement le produit.
 */
import {
  BarChart3, Bell, Boxes, ChefHat, ClipboardList, CreditCard, LayoutDashboard, Monitor, QrCode,
  ScrollText, ShieldCheck, Smartphone, Store, Truck, Users, WifiOff, type LucideIcon,
} from "lucide-react";

/** Coordonnées publiques d'All-In-Tech : À COMPLÉTER avec les vraies valeurs avant la mise en ligne. */
export const COMPANY = {
  name: "All-In-Tech",
  product: "SERVIO",
  email: "contact@allintech.sn",
  city: "Dakar, Sénégal",
  hours: "Lun – Sam · 9h – 19h",
};

export const NAV_LINKS = [
  { href: "/", label: "Accueil" },
  { href: "/fonctionnalites", label: "Fonctionnalités" },
  { href: "/tarifs", label: "Tarifs" },
  { href: "/a-propos", label: "À propos" },
  { href: "/faq", label: "FAQ" },
  { href: "/contact", label: "Contact" },
] as const;

export interface Pillar { icon: LucideIcon; title: string; text: string }

export const PILLARS: Pillar[] = [
  { icon: QrCode, title: "Commandes QR & à distance", text: "Sur table par QR code ou depuis le mini-site, sans application." },
  { icon: Boxes, title: "Stock en portions", text: "Déduction automatique à chaque vente, alertes avant rupture." },
  { icon: ChefHat, title: "Écran cuisine", text: "Les commandes arrivent en direct, triées par statut." },
  { icon: CreditCard, title: "Caisse rapide", text: "Espèces, Wave, Orange Money ou carte, rendu monnaie calculé." },
  { icon: BarChart3, title: "Rapports clairs", text: "Chiffre d'affaires, plats stars, heures de pointe." },
];

export const STEPS = [
  { n: "01", title: "Configurez en une soirée", text: "Ajoutez vos plats, vos ingrédients en portions, kg ou litres, et vos tables. Les QR codes s'impriment directement." },
  { n: "02", title: "Vos clients commandent", text: "Ils scannent le QR de leur table ou passent par votre mini-site pour le retrait et la livraison. Aucun compte à créer." },
  { n: "03", title: "Tout se synchronise", text: "La cuisine reçoit la commande, la caisse encaisse, le stock se met à jour. Vous suivez tout depuis votre téléphone." },
];

export interface Space { icon: LucideIcon; role: string; title: string; points: string[]; href: string; cta: string }

export const SPACES: Space[] = [
  {
    icon: LayoutDashboard, role: "Gérant", title: "Pilotez tout le restaurant",
    points: ["Tableau de bord en temps réel", "Menu, recettes et coût de revient", "Équipe et droits par rôle", "Rapports exportables"],
    href: "/connexion", cta: "Essayer l'espace gérant",
  },
  {
    icon: Monitor, role: "Caisse", title: "Encaissez sans attente",
    points: ["Prise de commande en quelques touches", "Wave, Orange Money, espèces, carte", "Rendu monnaie automatique", "Historique des ventes du jour"],
    href: "/connexion", cta: "Essayer la caisse",
  },
  {
    icon: ChefHat, role: "Cuisine", title: "Un écran pensé pour la tablette",
    points: ["Colonnes Nouvelles, En préparation, Prêtes", "Temps écoulé et alerte de retard", "Gros boutons, contraste fort", "Signal sonore à chaque commande"],
    href: "/connexion", cta: "Essayer l'écran cuisine",
  },
  {
    icon: Smartphone, role: "Client", title: "Commander sans application",
    points: ["Menu en photos sur téléphone", "Sur place, à emporter ou livraison", "Suivi de la commande en direct", "Paiement à la réception"],
    href: "/r/chez-fatou", cta: "Voir le mini-site démo",
  },
];

export interface FeatureGroup { id: string; icon: LucideIcon; title: string; intro: string; items: { icon: LucideIcon; title: string; text: string }[] }

export const FEATURE_GROUPS: FeatureGroup[] = [
  {
    id: "commandes", icon: ClipboardList, title: "Commandes", intro: "Toutes vos commandes au même endroit, quel que soit leur canal.",
    items: [
      { icon: QrCode, title: "QR code par table", text: "Chaque table a son QR. Le client commande, la commande arrive en cuisine avec le numéro de table." },
      { icon: Store, title: "Mini-site de commande", text: "Un lien à partager sur WhatsApp ou Instagram pour le retrait et la livraison." },
      { icon: Bell, title: "Notifications en direct", text: "Signal sonore et badge dès qu'une commande arrive, sur tous les écrans." },
      { icon: Truck, title: "Livraison et retrait", text: "Adresse et téléphone du client conservés sur son appareil pour la commande suivante." },
    ],
  },
  {
    id: "stock", icon: Boxes, title: "Stock & recettes", intro: "Le stock suit vos ventes, portion par portion.",
    items: [
      { icon: ScrollText, title: "Recettes en portions", text: "Chaque plat consomme ses ingrédients : 1 portion de riz, 0,2 kg d'oignons, 0,05 L d'huile." },
      { icon: Boxes, title: "Unités libres", text: "Portions, pièces, kg, litres ou votre propre unité, avec décimales." },
      { icon: Bell, title: "Alertes de seuil", text: "Vous savez quoi racheter avant la rupture, et quels plats deviennent indisponibles." },
      { icon: ClipboardList, title: "Historique complet", text: "Entrées, sorties, inventaires et ventes : chaque mouvement est tracé." },
    ],
  },
  {
    id: "caisse", icon: CreditCard, title: "Caisse & cuisine", intro: "Des écrans dédiés, rapides à prendre en main.",
    items: [
      { icon: Monitor, title: "Caisse tactile", text: "Grille de plats, ticket, encaissement et rendu monnaie en un écran." },
      { icon: CreditCard, title: "Moyens de paiement locaux", text: "Wave, Orange Money, espèces et carte, ventilés dans vos rapports." },
      { icon: ChefHat, title: "Écran cuisine", text: "Trois colonnes, temps écoulé, alertes de retard et mode plein écran." },
      { icon: WifiOff, title: "Pensé pour le terrain", text: "Interface légère, lisible sur petit écran et en plein service." },
    ],
  },
  {
    id: "gestion", icon: BarChart3, title: "Gestion & équipe", intro: "Les chiffres qui comptent, et chacun à sa place.",
    items: [
      { icon: BarChart3, title: "Rapports de ventes", text: "Chiffre d'affaires, panier moyen, canaux, plats les plus vendus, export CSV." },
      { icon: Users, title: "Rôles et permissions", text: "Gérant, manager, caissier, cuisine : chacun ne voit que ce qui le concerne." },
      { icon: ShieldCheck, title: "Accès sécurisés", text: "Comptes individuels, désactivables à tout moment." },
      { icon: LayoutDashboard, title: "Tableau de bord mobile", text: "Suivez la journée depuis votre téléphone, où que vous soyez." },
    ],
  },
];

export const FAQ: { q: string; a: string; cat: "Démarrage" | "Commandes" | "Paiement" | "Abonnement" }[] = [
  { cat: "Démarrage", q: "Faut-il installer une application ?", a: "Non. SERVIO fonctionne dans le navigateur, sur téléphone, tablette ou ordinateur. Vos clients n'installent rien non plus : un scan de QR code suffit." },
  { cat: "Démarrage", q: "Combien de temps pour être opérationnel ?", a: "La plupart des restaurants saisissent leur menu, leur stock et leurs tables en une soirée. L'équipe All-In-Tech peut vous accompagner pour la mise en place." },
  { cat: "Démarrage", q: "Quel matériel faut-il ?", a: "Un téléphone ou une tablette suffit pour commencer. Une tablette en cuisine et un écran à la caisse rendent le service plus confortable." },
  { cat: "Commandes", q: "Mes clients doivent-ils créer un compte ?", a: "Non. Ils scannent le QR de leur table ou ouvrent votre mini-site, choisissent leurs plats et valident. Leur nom et leur numéro sont simplement gardés sur leur téléphone pour la prochaine fois." },
  { cat: "Commandes", q: "Comment fonctionne le stock en portions ?", a: "Vous indiquez pour chaque plat ce qu'il consomme (par exemple 1 portion de riz et 0,2 kg d'oignons). À chaque vente, SERVIO déduit ces quantités et vous alerte quand un ingrédient passe sous son seuil." },
  { cat: "Commandes", q: "Puis-je gérer la livraison ?", a: "Oui. Le mini-site propose le retrait et la livraison. La commande arrive avec l'adresse et le téléphone du client ; la livraison reste assurée par vos soins." },
  { cat: "Paiement", q: "Le client paie-t-il en ligne ?", a: "Pas dans cette première version. Le client règle à la réception de sa commande, en espèces, Wave, Orange Money ou carte, et la caisse enregistre le moyen utilisé." },
  { cat: "Paiement", q: "Comment payer mon abonnement ?", a: "Par Wave, Orange Money ou virement, auprès d'All-In-Tech. Aucune carte bancaire n'est demandée à l'inscription." },
  { cat: "Abonnement", q: "Puis-je changer d'offre ?", a: "Oui, à tout moment, en contactant All-In-Tech depuis votre espace Abonnement. Le changement prend effet à la période suivante." },
  { cat: "Abonnement", q: "Que se passe-t-il si je ne renouvelle pas ?", a: "Après une courte période de grâce, l'accès est suspendu jusqu'au renouvellement. Contactez All-In-Tech : nous trouvons ensemble la meilleure solution." },
];
