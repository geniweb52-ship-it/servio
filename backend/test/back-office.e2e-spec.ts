import { Test } from '@nestjs/testing';
import { INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import { PasswordHasher, TokenService } from '@nestjs/authentication';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('Back-office : stock, menu, tables, paramètres (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const run = Date.now().toString(36);
  const restaurantIds: string[] = [];
  let gerant = '';
  let other = ''; // gérant d'un AUTRE restaurant
  let caissier = '';
  let manager = '';
  let restaurantId = '';
  const http = () => request(app.getHttpServer());
  const as = (token: string) => ({ Authorization: `Bearer ${token}` });

  const register = async (name: string) => {
    const res = await http().post('/auth/register').send({
      restaurantName: name, type: 'Restaurant', city: 'Dakar', ownerName: 'Gérant Test',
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

    const a = await register(`BO A ${run}`);
    gerant = a.accessToken;
    restaurantId = a.user.restaurantId;
    other = (await register(`BO B ${run}`)).accessToken;

    const tokens = app.get(TokenService);
    const mk = async (role: 'caissier' | 'manager') => {
      const u = await prisma.user.create({ data: { restaurantId, email: `${role}-${run}@test.servio.local`, name: role, passwordHash: 'x', role } });
      return (await tokens.issue(u.id)).accessToken;
    };
    caissier = await mk('caissier');
    manager = await mk('manager');
  });

  afterAll(async () => {
    await prisma.restaurant.deleteMany({ where: { id: { in: restaurantIds } } });
    await app.close();
  });

  let flourId = '';
  let catId = '';
  let dishId = '';

  it('stock : quantité initiale décimale → entrée « Stock initial » et nombres (pas de texte)', async () => {
    const res = await http().post('/stock-items').set(as(gerant)).send({ name: 'Oignons', unit: 'kg', category: 'Légumes', quantity: 2.5, alertThreshold: 1, unitCost: 600 }).expect(201);
    expect(res.body).toMatchObject({ name: 'Oignons', quantity: 2.5, alertThreshold: 1 });
    flourId = res.body.id;
    const moves = await http().get(`/stock-movements?stockItemId=${flourId}`).set(as(gerant)).expect(200);
    expect(moves.body).toHaveLength(1);
    expect(moves.body[0]).toMatchObject({ type: 'entree', quantity: 2.5, reason: 'Stock initial', userName: 'Gérant Test' });
  });

  it('stock : sortie, puis sortie trop grande → plancher à 0 ; type en majuscules accepté', async () => {
    await http().post(`/stock-items/${flourId}/movements`).set(as(gerant)).send({ type: 'sortie', quantity: -1.2 }).expect(201);
    let list = await http().get('/stock-items').set(as(gerant)).expect(200);
    expect(list.body.find((s: { id: string }) => s.id === flourId).quantity).toBe(1.3);
    await http().post(`/stock-items/${flourId}/movements`).set(as(gerant)).send({ type: 'SORTIE', quantity: -5 }).expect(201);
    list = await http().get('/stock-items').set(as(gerant)).expect(200);
    expect(list.body.find((s: { id: string }) => s.id === flourId).quantity).toBe(0);
  });

  it('stock : une entrée négative est refusée (400)', () =>
    http().post(`/stock-items/${flourId}/movements`).set(as(gerant)).send({ type: 'entree', quantity: -3 }).expect(400));

  it('menu : catégorie + plat avec recette décimale', async () => {
    catId = (await http().post('/categories').set(as(gerant)).send({ name: 'Plats' }).expect(201)).body.id;
    const res = await http().post('/dishes').set(as(gerant)).send({
      name: 'Yassa poulet', description: 'Oignons confits', price: 3500, categoryId: catId, popular: true,
      recipe: [{ stockItemId: flourId, quantity: 0.25 }],
    }).expect(201);
    expect(res.body).toMatchObject({ name: 'Yassa poulet', price: 3500, active: true, popular: true, recipe: [{ stockItemId: flourId, quantity: 0.25 }] });
    expect(res.body.restaurantId).toBeUndefined();
    dishId = res.body.id;
  });

  it('menu : modification partielle (désactivation) sans toucher la recette', async () => {
    const res = await http().patch(`/dishes/${dishId}`).set(as(gerant)).send({ active: false }).expect(200);
    expect(res.body).toMatchObject({ active: false, recipe: [{ stockItemId: flourId, quantity: 0.25 }] });
  });

  it('isolation : un autre restaurant ne voit ni ne modifie rien (404 / liste vide)', async () => {
    await http().patch(`/dishes/${dishId}`).set(as(other)).send({ price: 1 }).expect(404);
    await http().delete(`/stock-items/${flourId}`).set(as(other)).expect(404);
    expect((await http().get('/dishes').set(as(other)).expect(200)).body).toEqual([]);
    // Et il ne peut pas utiliser NOS ingrédients ni NOTRE catégorie dans ses plats.
    const cat = (await http().post('/categories').set(as(other)).send({ name: 'X' }).expect(201)).body.id;
    await http().post('/dishes').set(as(other)).send({ name: 'Vol', price: 100, categoryId: catId }).expect(400);
    await http().post('/dishes').set(as(other)).send({ name: 'Vol', price: 100, categoryId: cat, recipe: [{ stockItemId: flourId, quantity: 1 }] }).expect(400);
  });

  it('rôles : le caissier lit le menu mais ne le modifie pas', async () => {
    await http().get('/dishes').set(as(caissier)).expect(200);
    await http().post('/dishes').set(as(caissier)).send({ name: 'X', price: 1, categoryId: catId }).expect(403);
    await http().post('/stock-items').set(as(caissier)).send({ name: 'X', unit: 'kg' }).expect(403);
  });

  it('tables : le manager ne gère les tables que si le gérant l’autorise', async () => {
    await http().post('/tables').set(as(manager)).send({ name: 'Table 1' }).expect(403);
    await http().patch('/restaurant').set(as(gerant)).send({ managerCanManageTables: true }).expect(200);
    const t = await http().post('/tables').set(as(manager)).send({ name: 'Table 1', zone: 'Terrasse', seats: 6 }).expect(201);
    expect(t.body).toMatchObject({ name: 'Table 1', zone: 'Terrasse', seats: 6 });
    expect(t.body.qrToken).toBeUndefined();
    await http().patch(`/tables/${t.body.id}`).set(as(gerant)).send({ seats: 8 }).expect(200);
    await http().delete(`/tables/${t.body.id}`).set(as(gerant)).expect(204);
  });

  it('paramètres : seul le gérant modifie ; un lien public déjà pris → 409', async () => {
    await http().patch('/restaurant').set(as(manager)).send({ tagline: 'x' }).expect(403);
    const otherSlug = (await http().get('/restaurant').set(as(other)).expect(200)).body.slug;
    await http().patch('/restaurant').set(as(gerant)).send({ slug: otherSlug }).expect(409);
    const res = await http().patch('/restaurant').set(as(gerant)).send({ slug: `Mon Resto ${run}`, deliveryFee: 1000, acceptsDelivery: true }).expect(200);
    expect(res.body).toMatchObject({ slug: `mon-resto-${run}`, deliveryFee: 1000, acceptsDelivery: true });
    expect(res.body.nextOrderNumber).toBeUndefined();
  });

  it('suppression d’un ingrédient → retiré de la recette du plat', async () => {
    await http().delete(`/stock-items/${flourId}`).set(as(gerant)).expect(204);
    const dish = (await http().get('/dishes').set(as(gerant)).expect(200)).body.find((d: { id: string }) => d.id === dishId);
    expect(dish.recipe).toEqual([]);
  });

  it('rapport des ventes : calculé sur les vraies commandes, annulées exclues ; caissier refusé', async () => {
    const now = new Date();
    await prisma.order.create({ data: { restaurantId, number: 1, channel: 'table', subtotal: 7000, total: 7000, paid: true, paymentMethod: 'wave', status: 'terminee', items: { create: [{ dishId, name: 'Yassa poulet', unitPrice: 3500, quantity: 2 }] } } });
    await prisma.order.create({ data: { restaurantId, number: 2, channel: 'emporter', subtotal: 3500, total: 3500, status: 'annulee', items: { create: [{ dishId, name: 'Yassa poulet', unitPrice: 3500, quantity: 1 }] } } });
    const today = now.toISOString().slice(0, 10);
    const weekAgo = new Date(now.getTime() - 6 * 86_400_000).toISOString().slice(0, 10);
    const res = await http().get(`/stats/sales?from=${weekAgo}&to=${today}`).set(as(manager)).expect(200);
    expect(res.body).toMatchObject({ revenue: 7000, orders: 1, averageTicket: 7000, previousRevenue: 0 });
    expect(res.body.days).toHaveLength(7);
    expect(res.body.days.at(-1)).toMatchObject({ date: today, revenue: 7000, orders: 1, byChannel: { table: 1, emporter: 0 } });
    expect(res.body.byPayment).toMatchObject({ wave: 7000, especes: 0 });
    expect(res.body.topDishes[0]).toMatchObject({ name: 'Yassa poulet', quantity: 2, revenue: 7000 });
    await http().get(`/stats/sales?from=${weekAgo}&to=${today}`).set(as(caissier)).expect(403);
  });

  it('limites de l’offre : 10 tables maximum avec Essentiel', async () => {
    await prisma.subscription.update({ where: { restaurantId }, data: { planId: 'essentiel', status: 'actif', renewsAt: new Date(Date.now() + 86_400_000) } });
    await prisma.diningTable.createMany({ data: Array.from({ length: 10 }, (_, i) => ({ restaurantId, name: `T${i}` })) });
    const res = await http().post('/tables').set(as(gerant)).send({ name: 'T11' }).expect(403);
    expect(res.body.message).toContain('10 tables');
  });
});
