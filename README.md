# Servio — Frontend

Plateforme de gestion pour restaurants : **stock en portions**, **QR codes sur les tables** et **mini-site de commande à distance**.
Next.js 15 (App Router) · TypeScript · Tailwind CSS v4 · Zustand · lucide-react · qrcode.

## Démarrer

```bash
npm install
npm run dev        # http://localhost:3000
```

| Page | URL |
|---|---|
| Accueil (présentation) | `/` |
| Connexion | `/login` |
| Back-office | `/dashboard` · `/commandes` · `/stock` · `/menu` · `/tables` · `/parametres` |
| Mini-site (commande à distance : à emporter / livraison) | `/r/chez-fatou` |
| Menu d'une table (ouvert par le QR code) | `/r/chez-fatou/t/t_2` |
| Suivi de commande client | `/r/chez-fatou/commande/{id}` |

**Astuce démo :** ouvrez `/dashboard/commandes` dans un onglet et `/r/chez-fatou/t/t_2` dans un autre, puis passez une commande. Elle arrive en direct avec une alerte sonore, et les portions sont déduites du stock.

## Fonctionnement du stock

1. Le gérant crée ses **portions** (Stock → Nouvelle portion) : « Portion frites », « Portion fromage », « Canette Coca »… avec un seuil d'alerte et un coût d'achat.
2. Chaque **plat** (Menu) est composé de portions : *Cheeseburger = 1 pain + 1 steak + 1 portion fromage + 1 portion crudités + 1 portion frites*.
3. À chaque commande, les portions sont **déduites automatiquement**. Le plat s'affiche « Épuisé » sur le mini-site quand une portion manque.
4. Entrées (achats) et sorties (pertes, casse) se font depuis la page Stock. Tout l'historique est dans l'onglet « Mouvements ».

## Structure

```
src/
  app/
    dashboard/          back-office (layout avec sidebar + notifications)
    r/[slug]/           mini-site client, menu de table, suivi de commande
    login/  page.tsx    connexion, page de présentation
  components/
    ui.tsx              kit UI (Button, Input, Modal, Drawer, Badge, Switch…)
    client-menu.tsx     menu client + panier + validation
  lib/
    types.ts            types partagés (= futurs modèles Prisma)
    store.ts            données de démo (localStorage) → à remplacer par l'API
    seed.ts             données d'exemple « Chez Fatou »
    qr.ts               génération des QR et des cartes PNG à imprimer
```

## Brancher le backend NestJS

Pour l'instant, les données vivent dans `src/lib/store.ts` (localStorage, synchronisé entre onglets).
Chaque action du store correspond à un endpoint de l'API à créer. Voir `docs/backend.md` (routes REST, événements Socket.IO et schéma Prisma PostgreSQL).
