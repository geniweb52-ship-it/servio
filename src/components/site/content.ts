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

export type FaqCategory = "Découvrir" | "Commandes" | "Paiement" | "Abonnement";

/** Questions fréquentes. `home` = affichée sur la page d'accueil. Réponses limitées à ce que le produit fait réellement. */
export const FAQ: { q: string; a: string; cat: FaqCategory; home?: boolean }[] = [
  { home: true, cat: "Découvrir", q: "Qu'est-ce que SERVIO ?", a: "SERVIO est une plateforme de gestion de restaurant conçue par All-In-Tech. Elle réunit les commandes (sur place, par QR code et à distance), la caisse, l'écran cuisine, le stock, le menu, l'équipe et les rapports dans un seul outil." },
  { home: true, cat: "Découvrir", q: "À quels types de restaurants s'adresse SERVIO ?", a: "Aux restaurants, fast-foods, maquis, dibiteries, cafés et traiteurs, du petit établissement de quartier au restaurant avec plusieurs employés." },
  { home: true, cat: "Commandes", q: "Comment fonctionne la commande par QR code ?", a: "Chaque table a son QR code. Le client le scanne avec son téléphone, consulte la carte, choisit ses plats et valide. La commande arrive aussitôt en cuisine et à la caisse, avec le numéro de table. Le client n'a aucun compte à créer." },
  { home: true, cat: "Commandes", q: "Puis-je suivre mon stock automatiquement ?", a: "Oui. Pour chaque plat, vous indiquez ce qu'il consomme (par exemple 1 portion de poulet et 0,2 kg d'oignons). À chaque vente, SERVIO déduit ces quantités et vous alerte quand un produit passe sous son seuil. Les entrées, sorties et inventaires se saisissent en quelques touches." },
  { home: true, cat: "Découvrir", q: "SERVIO fonctionne-t-il sur smartphone ?", a: "Oui. SERVIO s'utilise dans le navigateur, sans installation, sur téléphone, tablette ou ordinateur. Le gérant peut suivre son activité depuis son téléphone, même hors du restaurant." },
  { home: true, cat: "Découvrir", q: "Plusieurs employés peuvent-ils utiliser la plateforme ?", a: "Oui. Chaque employé a son propre accès selon son rôle : gérant, manager, caissier ou cuisine. Chacun ne voit que ce qui le concerne. Le nombre d'utilisateurs dépend de l'offre choisie." },
  { home: true, cat: "Abonnement", q: "Comment fonctionne l'abonnement ?", a: "Vous commencez par un essai gratuit de 3 jours. Ensuite, trois offres mensuelles : Essentiel à 5 000 FCFA, Pro à 10 000 FCFA et Business à 15 000 FCFA. Vous pouvez changer d'offre en contactant All-In-Tech depuis votre espace." },
  { home: true, cat: "Paiement", q: "Le paiement en ligne est-il disponible ?", a: "Pas dans cette version. Le client règle à la réception de sa commande, en espèces, Wave, Orange Money ou carte, et la caisse enregistre le moyen de paiement utilisé." },
  { cat: "Commandes", q: "Puis-je gérer la livraison et la vente à emporter ?", a: "Oui. Votre mini-site de commande propose le retrait et la livraison. La commande arrive avec le nom, le téléphone et, si besoin, l'adresse du client. La livraison reste assurée par vos soins." },
  { cat: "Découvrir", q: "Quel matériel faut-il ?", a: "Un téléphone suffit pour commencer. Une tablette en cuisine et un écran à la caisse rendent le service plus confortable." },
];
