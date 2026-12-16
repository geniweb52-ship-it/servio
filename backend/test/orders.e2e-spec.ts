import { Test } from '@nestjs/testing';
import { INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('Commandes du personnel : caisse, cuisine, encaissement (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const run = Date.now().toString(36);
  const restaurantIds: string[] = [];
  const http = () => request(app.getHttpServer());
  const as = (token: string) => ({ Authorization: `Bearer ${token}` });
  const PASSWORD = 'motdepasse-test-123';

  let gerant = '';
  let caissier = '';
  let cuisine = '';
  let other = '';      // gérant d'un autre restaurant
  let restaurantId = '';
  let slug = '';
  let rizId = '';
  let thiebId = '';     // 0.5 kg de riz par portion
  let jusId = '';       // sans recette

  const register = async (name: string) => {
    const res = await http().post('/auth/register').send({
      restaurantName: name, type: 'Restaurant', city: 'Dakar', ownerName: 'Gérant Caisse',
      phone: '770000000', email: `${name.toLowerCase().replace(/\W+/g, '-')}@test.servio.local`, password: PASSWORD,
    }).expect(201);
    restaurantIds.push(res.body.user.restaurantId);
    return res.body as { accessToken: string; user: { restaurantId: string } };
  };

  /** Les routes d'équipe arrivent à l'étape 7 : membres créés directement en base. */
  const member = async (role: 'caissier' | 'cuisine' | 'manager') => {
    const email = `${role}-${run}@test.servio.local`;
    await prisma.user.create({ data: { restaurantId, name: `Prénom ${role}`, email, role, passwordHash: await app.get(PasswordHasher).hash(PASSWORD) } });
    return (await http().post('/auth/login').send({ email, password: PASSWORD }).expect(200)).body.accessToken as string;
  };

  const stock = async () => Number((await prisma.stockItem.findUniqueOrThrow({ where: { id: rizId } })).quantity);
  const order = (token: string, body: object) => http().post('/orders').set(as(token)).send(body);
  const setStatus = (token: string, id: string, status: string) => http().patch(`/orders/${id}/status`).set(as(token)).send({ status });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PasswordHasher).useValue(new PasswordHasher({ logN: 10 }))
      .compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();
    prisma = app.get(PrismaService);

    const a = await register(`Caisse A ${run}`);
    gerant = a.accessToken;
    restaurantId = a.user.restaurantId;
    slug = (await prisma.restaurant.findUniqueOrThrow({ where: { id: restaurantId } })).slug;
    other = (await register(`Caisse B ${run}`)).accessToken;
    caissier = await member('caissier');
    cuisine = await member('cuisine');

    rizId = (await http().post('/stock-items').set(as(gerant)).send({ name: 'Riz', unit: 'kg', category: 'Épicerie', quantity: 10, alertThreshold: 0, unitCost: 500 }).expect(201)).body.id;
    const cat = (await http().post('/categories').set(as(gerant)).send({ name: 'Plats' }).expect(201)).body.id;
    thiebId = (await http().post('/dishes').set(as(gerant)).send({ name: 'Thiéboudienne', price: 3000, categoryId: cat, recipe: [{ stockItemId: rizId, quantity: 0.5 }] }).expect(201)).body.id;
    jusId = (await http().post('/dishes').set(as(gerant)).send({ name: 'Bissap', price: 500, categoryId: cat }).expect(201)).body.id;
  });

  afterAll(async () => {
    await prisma.restaurant.deleteMany({ where: { id: { in: restaurantIds } } });
    await app.close();
  });

  it('caisse : vente au comptoir encaissée en une fois, prix relus, caissier enregistré, stock décompté', async () => {
    const before = await stock();
    const res = await order(caissier, {
      channel: 'comptoir', items: [{ dishId: thiebId, quantity: 2, unitPrice: 1 }, { dishId: jusId, quantity: 1 }],
      payment: { method: 'especes', cashReceived: 10000 },
    }).expect(201);
    expect(res.body).toMatchObject({ channel: 'comptoir', total: 6500, paid: true, paymentMethod: 'especes', cashReceived: 10000, cashierName: 'Prénom caissier', status: 'nouvelle' });
    expect(await stock()).toBeCloseTo(before - 1);
  });

  it('espèces insuffisantes : refusé, rien créé ni décompté', async () => {
    const before = await stock();
    const count = await prisma.order.count({ where: { restaurantId } });
    const res = await order(caissier, { channel: 'comptoir', items: [{ dishId: thiebId, quantity: 1 }], payment: { method: 'especes', cashReceived: 1000 } }).expect(400);
    expect(res.body.message).toMatch(/il manque 2000 F/);
    expect(await prisma.order.count({ where: { restaurantId } })).toBe(count);
    expect(await stock()).toBe(before);
  });

  it('la cuisine ne saisit ni n’encaisse ; un autre restaurant ne voit rien', async () => {
    await order(cuisine, { channel: 'comptoir', items: [{ dishId: jusId, quantity: 1 }] }).expect(403);
    const o = (await order(caissier, { channel: 'comptoir', items: [{ dishId: jusId, quantity: 1 }] }).expect(201)).body;
    await http().post(`/orders/${o.id}/payment`).set(as(cuisine)).send({ method: 'wave' }).expect(403);
    await setStatus(other, o.id, 'preparation').expect(404);
    await http().post(`/orders/${o.id}/payment`).set(as(other)).send({ method: 'wave' }).expect(404);
    const list = (await http().get('/orders').set(as(other)).expect(200)).body;
    expect(list).toEqual([]);
  });

  it('cycle complet : cuisine accepte puis prête, caisse encaisse et clôture ; pas de saut d’étape', async () => {
    const o = (await order(caissier, { channel: 'emporter', customerName: 'Awa', items: [{ dishId: jusId, quantity: 2 }] }).expect(201)).body;
    await setStatus(cuisine, o.id, 'prete').expect(409);
    const accepted = (await setStatus(cuisine, o.id, 'PREPARATION').expect(200)).body;
    expect(accepted.acceptedAt).toBeTruthy();
    const ready = (await setStatus(cuisine, o.id, 'prete').expect(200)).body;
    expect(ready.readyAt).toBeTruthy();
    await setStatus(cuisine, o.id, 'terminee').expect(403);
    const notPaid = await setStatus(caissier, o.id, 'terminee').expect(409);
    expect(notPaid.body.message).toMatch(/Encaissez/);
    const paid = (await http().post(`/orders/${o.id}/payment`).set(as(caissier)).send({ method: 'WAVE', cashReceived: 99999 }).expect(200)).body;
    expect(paid).toMatchObject({ paid: true, paymentMethod: 'wave' });
    expect(paid.cashReceived).toBeUndefined();
    await http().post(`/orders/${o.id}/payment`).set(as(caissier)).send({ method: 'especes' }).expect(409);
    expect((await setStatus(caissier, o.id, 'terminee').expect(200)).body.status).toBe('terminee');
    await setStatus(caissier, o.id, 'preparation').expect(409);
    // Servie puis remboursée : gérant seulement
    await setStatus(caissier, o.id, 'annulee').expect(403);
    expect((await setStatus(gerant, o.id, 'annulee').expect(200)).body.refundedAt).toBeTruthy();
  });

  it('annulation d’une commande « nouvelle » : les portions reviennent en stock', async () => {
    const before = await stock();
    const o = (await http().post(`/public/${slug}/orders`).send({ channel: 'emporter', customerName: 'Moussa', customerPhone: '771234567', items: [{ dishId: thiebId, quantity: 2 }] }).expect(201)).body;
    expect(await stock()).toBeCloseTo(before - 1);
    const res = (await setStatus(caissier, o.id, 'annulee').expect(200)).body;
    expect(res.cancelledAt).toBeTruthy();
    expect(res.refundedAt).toBeUndefined();
    expect(await stock()).toBeCloseTo(before);
    const back = await prisma.stockMovement.findFirstOrThrow({ where: { orderId: o.id, quantity: { gt: 0 } } });
    expect(back.reason).toMatch(/annulée/);
  });

  it('annulation en préparation : gérant seulement, sans remise en stock', async () => {
    const o = (await order(caissier, { channel: 'comptoir', items: [{ dishId: thiebId, quantity: 1 }] }).expect(201)).body;
    await setStatus(cuisine, o.id, 'preparation').expect(200);
    const before = await stock();
    await setStatus(caissier, o.id, 'annulee').expect(403);
    await setStatus(gerant, o.id, 'annulee').expect(200);
    expect(await stock()).toBe(before);
  });

  it('commande payée : seul le gérant/manager annule, et elle est marquée remboursée', async () => {
    const o = (await order(caissier, { channel: 'comptoir', items: [{ dishId: jusId, quantity: 1 }], payment: { method: 'orange_money' } }).expect(201)).body;
    const denied = await setStatus(caissier, o.id, 'annulee').expect(403);
    expect(denied.body.message).toMatch(/déjà payée/);
    const res = (await setStatus(gerant, o.id, 'annulee').expect(200)).body;
    expect(res.refundedAt).toBeTruthy();
    await http().post(`/orders/${o.id}/payment`).set(as(caissier)).send({ method: 'especes' }).expect(409);
  });

  it('deux caisses encaissent en même temps : une seule réussit', async () => {
    const o = (await order(caissier, { channel: 'comptoir', items: [{ dishId: jusId, quantity: 1 }] }).expect(201)).body;
    const results = await Promise.all([
      http().post(`/orders/${o.id}/payment`).set(as(caissier)).send({ method: 'especes', cashReceived: 500 }),
      http().post(`/orders/${o.id}/payment`).set(as(gerant)).send({ method: 'wave' }),
    ]);
    expect(results.map((r) => r.status).sort((x, y) => x - y)).toEqual([200, 409]);
  });

  it('deux écrans changent la même commande en même temps : une seule action passe', async () => {
    const o = (await order(caissier, { channel: 'comptoir', items: [{ dishId: thiebId, quantity: 1 }] }).expect(201)).body;
    const before = await stock();
    const results = await Promise.all([setStatus(cuisine, o.id, 'preparation'), setStatus(caissier, o.id, 'annulee')]);
    const codes = results.map((r) => r.status).sort((x, y) => x - y);
    expect(codes).toEqual([200, 409]);
    const final = await prisma.order.findUniqueOrThrow({ where: { id: o.id } });
    // Stock remis seulement si c'est l'annulation qui a gagné
    expect(await stock()).toBeCloseTo(final.status === 'annulee' ? before + 0.5 : before);
  });

  it('liste : en cours + du jour par défaut, historique par période (31 jours max)', async () => {
    const old = await prisma.order.create({
      data: { restaurantId, number: 9000, channel: 'comptoir', subtotal: 500, total: 500, status: 'terminee', paid: true, createdAt: new Date(Date.now() - 5 * 86_400_000) },
    });
    const stale = await prisma.order.create({
      data: { restaurantId, number: 9001, channel: 'table', subtotal: 500, total: 500, status: 'preparation', createdAt: new Date(Date.now() - 2 * 86_400_000) },
    });
    const today = (await http().get('/orders').set(as(cuisine)).expect(200)).body as { id: string; restaurantId?: string }[];
    expect(today.some((o) => o.id === stale.id)).toBe(true);
    expect(today.some((o) => o.id === old.id)).toBe(false);
    expect(today[0].restaurantId).toBeUndefined();

    const day = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString().slice(0, 10);
    const history = (await http().get('/orders').query({ from: day(6), to: day(0) }).set(as(gerant)).expect(200)).body as { id: string }[];
    expect(history.some((o) => o.id === old.id)).toBe(true);
    await http().get('/orders').query({ from: day(40), to: day(0) }).set(as(gerant)).expect(400);
    await http().get('/orders').query({ from: day(3) }).set(as(gerant)).expect(400);
  });
});
