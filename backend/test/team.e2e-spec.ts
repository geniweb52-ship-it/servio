import { Test } from '@nestjs/testing';
import { INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('Équipe du restaurant et factures côté gérant (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const run = Date.now().toString(36);
  const restaurantIds: string[] = [];
  const http = () => request(app.getHttpServer());
  const as = (token: string) => ({ Authorization: `Bearer ${token}` });
  const mail = (k: string) => `${k}-${run}@test.servio.local`;

  let gerant = '';
  let gerantId = '';
  let restaurantId = '';
  let other = '';

  const register = async (name: string) => {
    const res = await http().post('/auth/register').send({
      restaurantName: name, type: 'Restaurant', city: 'Dakar', ownerName: 'Gérant Équipe',
      phone: '770000000', email: `${name.toLowerCase().replace(/\W+/g, '-')}@test.servio.local`, password: 'motdepasse-test-123',
    }).expect(201);
    restaurantIds.push(res.body.user.restaurantId);
    return res.body as { accessToken: string; user: { id: string; restaurantId: string } };
  };
  const add = (body: object, token = gerant) => http().post('/team').set(as(token)).send(body);
  const login = (email: string, password: string) => http().post('/auth/login').send({ email, password });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PasswordHasher).useValue(new PasswordHasher({ logN: 10 }))
      .compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();
    prisma = app.get(PrismaService);
    const a = await register(`Equipe A ${run}`);
    gerant = a.accessToken;
    gerantId = a.user.id;
    restaurantId = a.user.restaurantId;
    other = (await register(`Equipe B ${run}`)).accessToken;
  });

  afterAll(async () => {
    await prisma.restaurant.deleteMany({ where: { id: { in: restaurantIds } } });
    await app.close();
  });

  it('ajout : mot de passe temporaire affiché une fois, à changer à la première connexion', async () => {
    const res = await add({ name: 'Awa Caisse', email: mail('awa').toUpperCase(), phone: '771112233', role: 'caissier' }).expect(201);
    expect(res.body.member).toMatchObject({ name: 'Awa Caisse', email: mail('awa'), role: 'caissier', active: true, mustChangePassword: true });
    expect(res.body.member.passwordHash).toBeUndefined();
    expect(res.body.temporaryPassword).toMatch(/^\w{4}-\w{4}-\w{4}$/);

    const session = await login(mail('awa'), res.body.temporaryPassword).expect(200);
    // tant que le mot de passe n'est pas changé, l'espace reste fermé
    await http().get('/orders').set(as(session.body.accessToken)).expect(403);

    const list = (await http().get('/team').set(as(gerant)).expect(200)).body as { email: string }[];
    expect(list.map((m) => m.email)).toEqual(expect.arrayContaining([mail('awa')]));
    expect(list).toHaveLength(2); // gérant + Awa
  });

  it('rôles interdits, e-mail déjà pris, seul le gérant gère l’équipe', async () => {
    await add({ name: 'Faux Gérant', email: mail('faux'), role: 'gerant' }).expect(400);
    await add({ name: 'Faux Admin', email: mail('faux'), role: 'super_admin' }).expect(400);
    const dup = await add({ name: 'Doublon', email: mail('awa'), role: 'cuisine' }).expect(409);
    expect(dup.body.message).toMatch(/déjà utilisée/);

    const m = (await add({ name: 'Moussa Manager', email: mail('moussa'), role: 'manager' }).expect(201)).body;
    await prisma.user.update({ where: { id: m.member.id }, data: { mustChangePassword: false } });
    const manager = (await login(mail('moussa'), m.temporaryPassword).expect(200)).body.accessToken;
    await http().get('/team').set(as(manager)).expect(403);
    await add({ name: 'X', email: mail('x'), role: 'cuisine' }, manager).expect(403);
  });

  it('garde-fous : le gérant ne change ni son rôle ni son accès ; un autre restaurant ne touche à rien', async () => {
    await http().patch(`/team/${gerantId}`).set(as(gerant)).send({ active: false }).expect(400);
    await http().patch(`/team/${gerantId}`).set(as(gerant)).send({ role: 'manager' }).expect(400);
    await http().delete(`/team/${gerantId}`).set(as(gerant)).expect(400);
    // son nom et son téléphone, oui
    expect((await http().patch(`/team/${gerantId}`).set(as(gerant)).send({ phone: '781234567' }).expect(200)).body.phone).toBe('781234567');

    const awa = await prisma.user.findUniqueOrThrow({ where: { email: mail('awa') } });
    await http().patch(`/team/${awa.id}`).set(as(other)).send({ active: false }).expect(404);
    await http().delete(`/team/${awa.id}`).set(as(other)).expect(404);
    await http().post(`/team/${awa.id}/reset-password`).set(as(other)).expect(404);
  });

  it('désactivation et changement de rôle : les connexions en cours sont coupées', async () => {
    const r = (await add({ name: 'Ibou Cuisine', email: mail('ibou'), role: 'cuisine' }).expect(201)).body;
    await prisma.user.update({ where: { id: r.member.id }, data: { mustChangePassword: false } });
    await new Promise((ok) => setTimeout(ok, 1100)); // jeton émis dans une seconde différente
    const token = (await login(mail('ibou'), r.temporaryPassword).expect(200)).body.accessToken;
    await http().get('/orders').set(as(token)).expect(200);

    await new Promise((ok) => setTimeout(ok, 1100));
    const off = await http().patch(`/team/${r.member.id}`).set(as(gerant)).send({ active: false }).expect(200);
    expect(off.body.active).toBe(false);
    await http().get('/orders').set(as(token)).expect(401);
    await login(mail('ibou'), r.temporaryPassword).expect(401);

    await http().patch(`/team/${r.member.id}`).set(as(gerant)).send({ active: true }).expect(200);
    const audit = await prisma.auditLog.findMany({ where: { restaurantId, targetId: r.member.id }, orderBy: { at: 'asc' } });
    expect(audit.map((a) => a.summary)).toEqual(expect.arrayContaining([expect.stringMatching(/accès désactivé/), expect.stringMatching(/accès réactivé/)]));
  });

  it('mot de passe oublié : nouveau mot de passe temporaire, l’ancien ne marche plus', async () => {
    const awa = await prisma.user.findUniqueOrThrow({ where: { email: mail('awa') } });
    const res = await http().post(`/team/${awa.id}/reset-password`).set(as(gerant)).expect(200);
    expect(res.body.temporaryPassword).toMatch(/^\w{4}-\w{4}-\w{4}$/);
    await login(mail('awa'), res.body.temporaryPassword).expect(200);
    expect((await prisma.user.findUniqueOrThrow({ where: { id: awa.id } })).mustChangePassword).toBe(true);
  });

  it('retirer : compte supprimé, e-mail libéré, l’historique garde le nom', async () => {
    const r = (await add({ name: 'Saliou Temporaire', email: mail('saliou'), role: 'caissier' }).expect(201)).body;
    await prisma.order.create({ data: { restaurantId, number: 9100, channel: 'comptoir', subtotal: 500, total: 500, paid: true, cashierName: 'Saliou Temporaire' } });
    await http().delete(`/team/${r.member.id}`).set(as(gerant)).expect(204);
    expect(await prisma.user.findUnique({ where: { id: r.member.id } })).toBeNull();
    expect((await prisma.order.findFirstOrThrow({ where: { restaurantId, number: 9100 } })).cashierName).toBe('Saliou Temporaire');
    await add({ name: 'Saliou Revenu', email: mail('saliou'), role: 'caissier' }).expect(201);
  });

  it('limite de l’offre : pas de dépassement, même avec des ajouts simultanés', async () => {
    // offre activée avec 4 membres maximum ; actifs : gérant, Awa, Moussa, Ibou, Saliou = 5 → déjà au-dessus
    const plan = await prisma.plan.findFirstOrThrow({ where: { id: 'essentiel' } });
    await prisma.subscription.update({ where: { restaurantId }, data: { planId: plan.id, status: 'actif', renewsAt: new Date(Date.now() + 30 * 86_400_000) } });
    const active = await prisma.user.count({ where: { restaurantId, active: true } });
    const res = await add({ name: 'De Trop', email: mail('trop'), role: 'cuisine' });
    if (plan.maxUsers !== null && active >= plan.maxUsers) {
      expect(res.status).toBe(403);
      expect(res.body.message).toMatch(/membres actifs/);
    }
    // place libérée puis deux ajouts en même temps pour la dernière place
    const members = await prisma.user.findMany({ where: { restaurantId, active: true, role: { not: 'gerant' } }, orderBy: { createdAt: 'asc' } });
    const max = plan.maxUsers ?? 0;
    for (const m of members.slice(0, Math.max(0, active - max + 1))) {
      await http().patch(`/team/${m.id}`).set(as(gerant)).send({ active: false }).expect(200);
    }
    const results = await Promise.all([
      add({ name: 'Course Un', email: mail('course1'), role: 'cuisine' }),
      add({ name: 'Course Deux', email: mail('course2'), role: 'cuisine' }),
    ]);
    expect(results.map((r) => r.status).sort((x, y) => x - y)).toEqual([201, 403]);
    expect(await prisma.user.count({ where: { restaurantId, active: true } })).toBe(max);
  });

  it('factures : le gérant voit ses paiements, pas ceux des autres', async () => {
    await prisma.invoice.create({ data: { number: `T-${run}`, restaurantId, planId: 'essentiel', amount: 5000, status: 'payee', method: 'wave', paidAt: new Date() } });
    const mine = (await http().get('/subscription/invoices').set(as(gerant)).expect(200)).body;
    expect(mine).toEqual([expect.objectContaining({ number: `T-${run}`, amount: 5000, method: 'wave', status: 'payee' })]);
    expect((await http().get('/subscription/invoices').set(as(other)).expect(200)).body).toEqual([]);
  });
});
