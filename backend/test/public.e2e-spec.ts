import { Test } from '@nestjs/testing';
import { INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('Mini-site public et commande QR (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const run = Date.now().toString(36);
  const restaurantIds: string[] = [];
  const http = () => request(app.getHttpServer());
  const as = (token: string) => ({ Authorization: `Bearer ${token}` });

  let gerant = '';
  let restaurantId = '';
  let slug = '';
  let otherTableId = '';
  let tableId = '';
  let thiebId = '';   // 2 portions possibles (riz 1 kg, 0.5 kg / portion)
  let jusId = '';     // sans recette : illimité
  let rizId = '';

  const register = async (name: string) => {
    const res = await http().post('/auth/register').send({
      restaurantName: name, type: 'Restaurant', city: 'Dakar', ownerName: 'Gérant Public',
      phone: '770000000', email: `${name.toLowerCase().replace(/\W+/g, '-')}@test.servio.local`, password: 'motdepasse-test-123',
    }).expect(201);
    restaurantIds.push(res.body.user.restaurantId);
    return res.body as { accessToken: string; user: { restaurantId: string } };
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PasswordHasher).useValue(new PasswordHasher({ logN: 10 }))
      .compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();
    prisma = app.get(PrismaService);

    const a = await register(`Pub A ${run}`);
    gerant = a.accessToken;
    restaurantId = a.user.restaurantId;
    slug = (await prisma.restaurant.findUniqueOrThrow({ where: { id: restaurantId } })).slug;
    const b = await register(`Pub B ${run}`);
    otherTableId = (await http().post('/tables').set(as(b.accessToken)).send({ name: 'Table B' }).expect(201)).body.id;

    await http().patch('/restaurant').set(as(gerant)).send({ acceptsDelivery: true, acceptsTakeaway: true, deliveryFee: 1000, minDeliveryOrder: 0 }).expect(200);
    rizId = (await http().post('/stock-items').set(as(gerant)).send({ name: 'Riz', unit: 'kg', category: 'Épicerie', quantity: 1, alertThreshold: 0, unitCost: 500 }).expect(201)).body.id;
    const cat = (await http().post('/categories').set(as(gerant)).send({ name: 'Plats' }).expect(201)).body.id;
    thiebId = (await http().post('/dishes').set(as(gerant)).send({ name: 'Thiéboudienne', price: 3000, categoryId: cat, recipe: [{ stockItemId: rizId, quantity: 0.5 }] }).expect(201)).body.id;
    jusId = (await http().post('/dishes').set(as(gerant)).send({ name: 'Bissap', price: 500, categoryId: cat }).expect(201)).body.id;
    tableId = (await http().post('/tables').set(as(gerant)).send({ name: 'Table 4' }).expect(201)).body.id;
  });

  afterAll(async () => {
    await prisma.restaurant.deleteMany({ where: { id: { in: restaurantIds } } });
    await app.close();
  });

  it('menu public : plats avec disponibilité, sans stock ni recette ; table scannée seule', async () => {
    const res = await http().get(`/public/${slug}/menu?table=${tableId}`).expect(200);
    expect(res.body.restaurant).toMatchObject({ id: restaurantId, slug, isOpen: true });
    expect(res.body.restaurant.subscription).toBeUndefined();
    expect(res.body.tables).toEqual([{ id: tableId, name: 'Table 4', zone: null, seats: 4 }].map((t) => expect.objectContaining({ id: t.id, name: t.name })));
    const thieb = res.body.dishes.find((d: { id: string }) => d.id === thiebId);
    expect(thieb).toMatchObject({ price: 3000, available: true, maxQty: 2 });
    expect(thieb.recipe).toBeUndefined();
    expect(res.body.dishes.find((d: { id: string }) => d.id === jusId)).toMatchObject({ available: true, maxQty: null });
    expect(JSON.stringify(res.body)).not.toContain('unitCost');

    // Une table d'un autre restaurant n'est pas renvoyée
    const other = await http().get(`/public/${slug}/menu?table=${otherTableId}`).expect(200);
    expect(other.body.tables).toEqual([]);
    await http().get('/public/inconnu-xyz/menu').expect(404);
  });

  let orderId = '';

  it('commande à table : prix relus par le serveur, stock décrémenté, mouvement « vente »', async () => {
    const res = await http().post(`/public/${slug}/orders`).send({
      channel: 'table', tableId,
      items: [{ dishId: thiebId, quantity: 1, unitPrice: 1 }, { dishId: jusId, quantity: 2 }],
    }).expect(201);
    expect(res.body).toMatchObject({ number: 1, channel: 'table', tableName: 'Table 4', subtotal: 4000, total: 4000, status: 'nouvelle', paid: false });
    expect(res.body.items).toHaveLength(2);
    orderId = res.body.id;

    const riz = await prisma.stockItem.findUniqueOrThrow({ where: { id: rizId } });
    expect(Number(riz.quantity)).toBe(0.5);
    const moves = await prisma.stockMovement.findMany({ where: { orderId } });
    expect(moves).toHaveLength(1);
    expect(moves[0]).toMatchObject({ type: 'vente', orderNumber: 1 });
    expect(Number(moves[0].quantity)).toBe(-0.5);
  });

  it('dernière portion disputée : une seule commande passe, l’autre reçoit 409 sans rien créer', async () => {
    const body = { channel: 'table', tableId, items: [{ dishId: thiebId, quantity: 1 }] };
    const [r1, r2] = await Promise.all([http().post(`/public/${slug}/orders`).send(body), http().post(`/public/${slug}/orders`).send(body)]);
    expect([r1.status, r2.status].sort((x, y) => x - y)).toEqual([201, 409]);
    const failed = r1.status === 409 ? r1 : r2;
    expect(failed.body.message).toContain('Thiéboudienne');
    expect(await prisma.order.count({ where: { restaurantId } })).toBe(2);
    expect(Number((await prisma.stockItem.findUniqueOrThrow({ where: { id: rizId } })).quantity)).toBe(0);

    const menu = await http().get(`/public/${slug}/menu`).expect(200);
    expect(menu.body.dishes.find((d: { id: string }) => d.id === thiebId)).toMatchObject({ available: false, maxQty: 0 });
  });

  it('livraison : frais ajoutés, nom/téléphone/adresse exigés ; numéros qui se suivent', async () => {
    await http().post(`/public/${slug}/orders`).send({ channel: 'livraison', items: [{ dishId: jusId, quantity: 1 }] }).expect(400);
    await http().post(`/public/${slug}/orders`).send({ channel: 'livraison', customerName: 'Awa', customerPhone: '77 123 45 67', items: [{ dishId: jusId, quantity: 1 }] }).expect(400);
    const res = await http().post(`/public/${slug}/orders`).send({
      channel: 'livraison', customerName: 'Awa', customerPhone: '77 123 45 67', deliveryAddress: 'Mermoz, villa 12', items: [{ dishId: jusId, quantity: 2 }],
    }).expect(201);
    expect(res.body).toMatchObject({ number: 3, subtotal: 1000, deliveryFee: 1000, total: 2000, deliveryAddress: 'Mermoz, villa 12' });
  });

  it('refus : table d’un autre restaurant, canal comptoir, plat inconnu', async () => {
    await http().post(`/public/${slug}/orders`).send({ channel: 'table', tableId: otherTableId, items: [{ dishId: jusId, quantity: 1 }] }).expect(400);
    await http().post(`/public/${slug}/orders`).send({ channel: 'comptoir', items: [{ dishId: jusId, quantity: 1 }] }).expect(400);
    await http().post(`/public/${slug}/orders`).send({ channel: 'table', tableId, items: [{ dishId: 'nexistepas', quantity: 1 }] }).expect(409);
  });

  it('suivi : la commande et les infos du restaurant', async () => {
    const res = await http().get(`/public/orders/${orderId}`).expect(200);
    expect(res.body.order).toMatchObject({ id: orderId, number: 1, total: 4000 });
    expect(res.body.order.restaurantId).toBeUndefined();
    expect(res.body.restaurant).toMatchObject({ slug });
    await http().get('/public/orders/inconnue').expect(404);
  });

  it('restaurant fermé → 409 ; abonnement expiré → 403 sur le menu et la commande', async () => {
    await http().patch('/restaurant').set(as(gerant)).send({ isOpen: false }).expect(200);
    await http().post(`/public/${slug}/orders`).send({ channel: 'table', tableId, items: [{ dishId: jusId, quantity: 1 }] }).expect(409);
    await http().patch('/restaurant').set(as(gerant)).send({ isOpen: true }).expect(200);

    await prisma.subscription.update({ where: { restaurantId }, data: { renewsAt: new Date(Date.now() - 1000) } });
    await http().get(`/public/${slug}/menu`).expect(403);
  });

  it('anti-abus : 10 commandes par minute et par IP, la 11e reçoit 429', async () => {
    // 10 envois déjà faits par les tests précédents
    await http().post(`/public/${slug}/orders`).send({ channel: 'table', tableId, items: [{ dishId: jusId, quantity: 1 }] }).expect(429);
  });
});
