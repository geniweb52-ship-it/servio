# Servio — Contrat backend (NestJS + PostgreSQL + Prisma)

Multi-restaurants : chaque restaurant est un **tenant**. Toutes les routes du back-office sont filtrées par `restaurantId`, tiré du JWT de l'utilisateur connecté.

## Modules NestJS

`auth` · `restaurants` · `stock` · `menu` · `tables` · `orders` · `public` (mini-site, sans auth) · `realtime` (gateway Socket.IO)

## Routes REST

| Action du store (front) | Endpoint |
|---|---|
| connexion | `POST /auth/login` → `{ accessToken, user }` |
| `updateRestaurant` | `PATCH /restaurant` |
| `upsertStockItem` | `POST /stock-items` · `PATCH /stock-items/:id` |
| `deleteStockItem` | `DELETE /stock-items/:id` |
| `moveStock` | `POST /stock-items/:id/movements` `{ type, quantity, reason }` |
| liste des mouvements | `GET /stock-movements?stockItemId=&from=&to=` |
| `upsertDish` / `toggleDish` | `POST /dishes` · `PATCH /dishes/:id` (avec `recipe[]`) |
| `addCategory` | `POST /categories` |
| `upsertTable` / `deleteTable` | `POST /tables` · `PATCH /tables/:id` · `DELETE /tables/:id` |
| `setOrderStatus` | `PATCH /orders/:id/status` |
| `markPaid` | `POST /orders/:id/payment` `{ method }` |
| tableau de bord | `GET /stats/today` |

### Routes publiques (mini-site et QR)

| Usage | Endpoint |
|---|---|
| Menu + infos du restaurant | `GET /public/:slug/menu` (plats actifs, avec `available` calculé) |
| Vérifier une table scannée | `GET /public/:slug/tables/:tableId` |
| `placeOrder` | `POST /public/:slug/orders` |
| Suivi | `GET /public/orders/:id` (+ abonnement Socket.IO) |

**Important :** `POST /public/:slug/orders` doit, dans **une seule transaction Prisma** (`prisma.$transaction`) :
1. recalculer les prix côté serveur (ne jamais faire confiance au prix envoyé par le client) ;
2. vérifier que le stock suffit pour chaque portion de la recette ;
3. créer la commande, puis décrémenter les portions et écrire les `StockMovement` de type `VENTE`.

Pour éviter les doubles ventes simultanées, décrémentez avec une condition : `UPDATE ... SET quantity = quantity - x WHERE id = ? AND quantity >= x`, et annulez la transaction si une ligne n'est pas mise à jour.

## Socket.IO

- Room `restaurant:{id}` (personnel) : `order.created`, `order.updated`, `stock.low`
- Room `order:{id}` (client) : `order.updated`

## Schéma Prisma (PostgreSQL)

```prisma
generator client { provider = "prisma-client-js" }
datasource db { provider = "postgresql"; url = env("DATABASE_URL") }

enum Role { OWNER MANAGER CASHIER KITCHEN }
enum MovementType { ENTREE SORTIE VENTE AJUSTEMENT }
enum OrderChannel { TABLE EMPORTER LIVRAISON }
enum OrderStatus { NOUVELLE PREPARATION PRETE TERMINEE ANNULEE }
enum PaymentMethod { ESPECES WAVE ORANGE_MONEY CARTE }

model Restaurant {
  id               String   @id @default(cuid())
  name             String
  slug             String   @unique
  tagline          String?
  phone            String?
  address          String?
  brandColor       String   @default("#ff5b1f")
  isOpen           Boolean  @default(true)
  openingHours     String?
  acceptsTakeaway  Boolean  @default(true)
  acceptsDelivery  Boolean  @default(false)
  deliveryFee      Int      @default(0)
  minDeliveryOrder Int      @default(0)
  nextOrderNumber  Int      @default(1)
  createdAt        DateTime @default(now())
  users       User[]
  stockItems  StockItem[]
  categories  MenuCategory[]
  dishes      Dish[]
  tables      DiningTable[]
  orders      Order[]
}

model User {
  id           String     @id @default(cuid())
  restaurantId String
  restaurant   Restaurant @relation(fields: [restaurantId], references: [id], onDelete: Cascade)
  name         String
  email        String     @unique
  phone        String?
  passwordHash String
  role         Role       @default(MANAGER)
  createdAt    DateTime   @default(now())
}

model StockItem {
  id             String     @id @default(cuid())
  restaurantId   String
  restaurant     Restaurant @relation(fields: [restaurantId], references: [id], onDelete: Cascade)
  name           String     // « Portion frites »
  unit           String     // portion, pièce, canette…
  category       String
  quantity       Int        @default(0)
  alertThreshold Int        @default(0)
  unitCost       Int        @default(0) // FCFA
  movements      StockMovement[]
  recipeLines    RecipeLine[]
  @@index([restaurantId])
}

model StockMovement {
  id          String       @id @default(cuid())
  stockItemId String
  stockItem   StockItem    @relation(fields: [stockItemId], references: [id], onDelete: Cascade)
  type        MovementType
  quantity    Int          // + entrée / − sortie
  reason      String?
  orderId     String?
  userId      String?
  createdAt   DateTime     @default(now())
  @@index([stockItemId, createdAt])
}

model MenuCategory {
  id           String     @id @default(cuid())
  restaurantId String
  restaurant   Restaurant @relation(fields: [restaurantId], references: [id], onDelete: Cascade)
  name         String
  position     Int        @default(0)
  dishes       Dish[]
}

model Dish {
  id           String       @id @default(cuid())
  restaurantId String
  restaurant   Restaurant   @relation(fields: [restaurantId], references: [id], onDelete: Cascade)
  categoryId   String
  category     MenuCategory @relation(fields: [categoryId], references: [id])
  name         String
  description  String?
  price        Int
  imageUrl     String?
  active       Boolean      @default(true)
  popular      Boolean      @default(false)
  recipe       RecipeLine[]
  @@index([restaurantId])
}

model RecipeLine {
  dishId      String
  dish        Dish      @relation(fields: [dishId], references: [id], onDelete: Cascade)
  stockItemId String
  stockItem   StockItem @relation(fields: [stockItemId], references: [id], onDelete: Cascade)
  quantity    Int       @default(1)
  @@id([dishId, stockItemId])
}

model DiningTable {
  id           String     @id @default(cuid())
  restaurantId String
  restaurant   Restaurant @relation(fields: [restaurantId], references: [id], onDelete: Cascade)
  name         String
  zone         String     @default("Salle")
  seats        Int        @default(4)
  qrToken      String     @unique @default(cuid()) // utilisé dans l'URL du QR
  orders       Order[]
}

model Order {
  id              String         @id @default(cuid())
  restaurantId    String
  restaurant      Restaurant     @relation(fields: [restaurantId], references: [id], onDelete: Cascade)
  number          Int
  channel         OrderChannel
  tableId         String?
  table           DiningTable?   @relation(fields: [tableId], references: [id])
  customerName    String?
  customerPhone   String?
  deliveryAddress String?
  note            String?
  subtotal        Int
  deliveryFee     Int            @default(0)
  total           Int
  status          OrderStatus    @default(NOUVELLE)
  paid            Boolean        @default(false)
  paymentMethod   PaymentMethod?
  items           OrderItem[]
  createdAt       DateTime       @default(now())
  updatedAt       DateTime       @updatedAt
  @@unique([restaurantId, number])
  @@index([restaurantId, status, createdAt])
}

model OrderItem {
  id        String @id @default(cuid())
  orderId   String
  order     Order  @relation(fields: [orderId], references: [id], onDelete: Cascade)
  dishId    String
  name      String // copie du nom au moment de la vente
  unitPrice Int    // copie du prix au moment de la vente
  quantity  Int
  note      String?
}
```

> Astuce : en production, utilisez `qrToken` dans l'URL du QR (`/r/{slug}/t/{qrToken}`) plutôt que l'id de la table, pour qu'on ne puisse pas deviner les autres tables.
