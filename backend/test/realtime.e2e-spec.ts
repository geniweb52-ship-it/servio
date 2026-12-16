import { Test } from '@nestjs/testing';
import { INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import type { Server as HttpServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { io, type Socket } from 'socket.io-client';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { RealtimeGateway } from '../src/realtime/realtime.gateway.js';

describe('Temps réel Socket.IO (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let url = '';
  const run = Date.now().toString(36);
  const restaurantIds: string[] = [];
  const sockets: Socket[] = [];
  const http = () => request(app.getHttpServer());
  const as = (token: string) => ({ Authorization: `Bearer ${token}` });

  let gerant = '';
  let other = '';
  let restaurantId = '';
  let otherRestaurantId = '';
  let slug = '';
  let rizId = '';
  let thiebId = '';

  const register = async (name: string) => {
    const res = await http().post('/auth/register').send({
      restaurantName: name, type: 'Restaurant', city: 'Dakar', ownerName: 'Gérant Direct',
      phone: '770000000', email: `${name.toLowerCase().replace(/\W+/g, '-')}@test.servio.local`, password: 'motdepasse-test-123',
    }).expect(201);
    restaurantIds.push(res.body.user.restaurantId);
    return res.body as { accessToken: string; user: { id: string; restaurantId: string } };
  };

  /** Ouvre une connexion et attend qu'elle soit établie (ou refusée). */
  const connect = (token?: string) => new Promise<Socket>((resolve) => {
    const s = io(url, { transports: ['websocket'], auth: token ? { token } : {}, reconnection: false, forceNew: true });
    sockets.push(s);
    s.on('connect', () => setTimeout(() => resolve(s), 150)); // laisse le serveur placer la connexion dans sa salle
    s.on('connect_error', () => resolve(s));
  });
  const next = <T>(s: Socket, event: string, ms = 2000) => new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`pas de « ${event} »`)), ms);
    s.once(event, (data: T) => { clearTimeout(t); resolve(data); });
  });
  /** Vérifie qu'un événement N'arrive PAS. */
  const silent = (s: Socket, event: string, ms = 400) => new Promise<boolean>((resolve) => {
    const t = setTimeout(() => { s.off(event, on); resolve(true); }, ms);
    const on = () => { clearTimeout(t); resolve(false); };
    s.once(event, on);
  });
  const disconnected = (s: Socket, ms = 2000) => new Promise<boolean>((resolve) => {
    if (!s.connected) return resolve(true);
    const t = setTimeout(() => resolve(false), ms);
    s.once('disconnect', () => { clearTimeout(t); resolve(true); });
  });
  const join = (s: Socket, room: string) => s.timeout(2000).emitWithAck('join', { room }) as Promise<{ ok: boolean; error?: string }>;
  const publicOrder = (qty = 1) => http().post(`/public/${slug}/orders`).send({
    channel: 'emporter', customerName: 'Fatou', customerPhone: '771234567', items: [{ dishId: thiebId, quantity: qty }],
  }).expect(201).then((r) => r.body as { id: string; number: number });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PasswordHasher).useValue(new PasswordHasher({ logN: 10 }))
      .compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.listen(0);
    url = `http://127.0.0.1:${((app.getHttpServer() as unknown as HttpServer).address() as AddressInfo).port}`;
    prisma = app.get(PrismaService);

    const a = await register(`Direct A ${run}`);
    gerant = a.accessToken;
    restaurantId = a.user.restaurantId;
    slug = (await prisma.restaurant.findUniqueOrThrow({ where: { id: restaurantId } })).slug;
    const b = await register(`Direct B ${run}`);
    other = b.accessToken;
    otherRestaurantId = b.user.restaurantId;

    rizId = (await http().post('/stock-items').set(as(gerant)).send({ name: 'Riz', unit: 'kg', category: 'Épicerie', quantity: 3, alertThreshold: 1, unitCost: 500 }).expect(201)).body.id;
    const cat = (await http().post('/categories').set(as(gerant)).send({ name: 'Plats' }).expect(201)).body.id;
    thiebId = (await http().post('/dishes').set(as(gerant)).send({ name: 'Thiéboudienne', price: 3000, categoryId: cat, recipe: [{ stockItemId: rizId, quantity: 0.5 }] }).expect(201)).body.id;
  });

  afterAll(async () => {
    sockets.forEach((s) => s.disconnect());
    await prisma.restaurant.deleteMany({ where: { id: { in: restaurantIds } } });
    await app.close();
  });

  it('le personnel reçoit les nouvelles commandes et le stock de SON restaurant, jamais celles des autres', async () => {
    const mine = await connect(gerant);
    const theirs = await connect(other);
    expect(mine.connected && theirs.connected).toBe(true);

    const created = next<{ id: string; total: number }>(mine, 'order.created');
    const stock = next<{ id: string; quantity: number }[]>(mine, 'stock.updated');
    const leak = silent(theirs, 'order.created');
    const order = await publicOrder(1);
    expect(await created).toMatchObject({ id: order.id, total: 3000 });
    expect((await stock).find((i) => i.id === rizId)?.quantity).toBeCloseTo(2.5);
    expect(await leak).toBe(true);
  });

  it('salle d’un autre restaurant : refusée ; sa propre salle : acceptée', async () => {
    const s = await connect(gerant);
    expect(await join(s, `restaurant:${otherRestaurantId}`)).toEqual({ ok: false, error: 'Accès refusé.' });
    expect(await join(s, `restaurant:${restaurantId}`)).toEqual({ ok: true });
    const visitor = await connect();
    expect(await join(visitor, `restaurant:${restaurantId}`)).toMatchObject({ ok: false });
  });

  it('jeton invalide : connexion fermée', async () => {
    const s = await connect('pas-un-jeton');
    expect(await disconnected(s)).toBe(true);
  });

  it('suivi client : sans compte, la page reçoit les changements de SA commande', async () => {
    const order = await publicOrder(1);
    const client = await connect();
    expect(client.connected).toBe(true);
    expect(await join(client, `order:${order.id}`)).toEqual({ ok: true });
    expect(await join(client, 'order:inexistante')).toMatchObject({ ok: false, error: 'Commande introuvable.' });

    const updated = next<{ id: string; status: string }>(client, 'order.updated');
    await http().patch(`/orders/${order.id}/status`).set(as(gerant)).send({ status: 'preparation' }).expect(200);
    expect(await updated).toMatchObject({ id: order.id, status: 'preparation' });
  });

  it('une page de suivi ne peut pas écouter plus de 5 commandes', async () => {
    const client = await connect();
    await http().post(`/stock-items/${rizId}/movements`).set(as(gerant)).send({ type: 'entree', quantity: 10 }).expect(201);
    const ids: string[] = [];
    for (let i = 0; i < 6; i++) ids.push((await publicOrder(1)).id);
    const replies = [];
    for (const id of ids) replies.push(await join(client, `order:${id}`));
    expect(replies.filter((r) => r.ok)).toHaveLength(5);
    expect(replies.at(-1)).toMatchObject({ ok: false, error: 'Trop de commandes suivies.' });
  });

  it('stock.low : envoyé quand un article passe sous son seuil d’alerte', async () => {
    const s = await connect(gerant);
    const current = Number((await prisma.stockItem.findUniqueOrThrow({ where: { id: rizId } })).quantity);
    // ramène à 1.5 kg (seuil 1 kg), puis une vente de 0.5 kg → 1 kg : passage sous le seuil
    await http().post(`/stock-items/${rizId}/movements`).set(as(gerant)).send({ type: 'ajustement', quantity: 1.5 - current }).expect(201);
    const low = next<{ id: string; quantity: number }[]>(s, 'stock.low');
    await publicOrder(1);
    expect((await low).map((i) => i.id)).toEqual([rizId]);
  });

  it('révocation (« déconnecter partout », compte désactivé) : le direct est coupé à la revérification', async () => {
    const a = await register(`Direct C ${run}`);
    const s = await connect(a.accessToken);
    expect(s.connected).toBe(true);
    await app.get(RealtimeGateway).recheck();
    expect(s.connected).toBe(true); // rien n'a changé : reste connecté

    await prisma.user.update({ where: { id: a.user.id }, data: { sessionsRevokedAt: new Date(Date.now() + 1000) } });
    const cut = disconnected(s);
    await app.get(RealtimeGateway).recheck();
    expect(await cut).toBe(true);
  });

  it('abonnement suspendu : connexion refusée et connexions ouvertes coupées', async () => {
    const a = await register(`Direct D ${run}`);
    const s = await connect(a.accessToken);
    expect(s.connected).toBe(true);
    await prisma.subscription.update({ where: { restaurantId: a.user.restaurantId }, data: { status: 'suspendu' } });
    const cut = disconnected(s);
    await app.get(RealtimeGateway).recheck();
    expect(await cut).toBe(true);
    const again = await connect(a.accessToken);
    expect(await disconnected(again)).toBe(true);
  });
});
