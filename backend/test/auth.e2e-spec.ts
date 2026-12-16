import { Test } from '@nestjs/testing';
import { INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('Authentification (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const run = Date.now().toString(36);
  const email = `gerant-${run}@test.servio.local`;
  const password = 'motdepasse-test-123';
  const signup = {
    restaurantName: `Test Resto ${run}`, type: 'Maquis', city: 'Dakar', ownerName: 'Awa Test',
    phone: '77 000 00 00', email, password,
  };
  let token = '';

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PasswordHasher).useValue(new PasswordHasher({ logN: 10 })) // hash rapide pour les tests
      .compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await prisma.restaurant.deleteMany({ where: { users: { some: { email } } } });
    await app.close();
  });

  it('inscription : crée restaurant + gérant + essai de 3 jours et renvoie un jeton', async () => {
    const res = await request(app.getHttpServer()).post('/auth/register').send(signup).expect(201);
    expect(res.body.accessToken).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ email, role: 'gerant', name: 'Awa Test', restaurantName: signup.restaurantName });
    expect(res.body.user.passwordHash).toBeUndefined();
    token = res.body.accessToken;

    const sub = await prisma.subscription.findFirstOrThrow({ where: { restaurantId: res.body.user.restaurantId } });
    expect(sub).toMatchObject({ planId: null, status: 'essai' });
    const days = (sub.renewsAt.getTime() - Date.now()) / 86_400_000;
    expect(days).toBeGreaterThan(2.9);
    expect(days).toBeLessThanOrEqual(3);
  });

  it('inscription : même e-mail → 409', async () => {
    const res = await request(app.getHttpServer()).post('/auth/register').send({ ...signup, restaurantName: 'Autre nom' }).expect(409);
    expect(res.body.message).toContain('existe déjà');
  });

  it('inscription : données invalides → 400 avec message', async () => {
    const res = await request(app.getHttpServer()).post('/auth/register').send({ ...signup, email: 'pas-un-email', password: '123' }).expect(400);
    expect(JSON.stringify(res.body)).toContain('8 caractères minimum');
  });

  it('/auth/me avec le jeton → utilisateur, restaurant et abonnement', async () => {
    const res = await request(app.getHttpServer()).get('/auth/me').set('Authorization', `Bearer ${token}`).expect(200);
    expect(res.body.user.email).toBe(email);
    expect(res.body.restaurant).toMatchObject({ name: signup.restaurantName, type: 'Maquis', city: 'Dakar' });
    expect(res.body.restaurant.slug).toMatch(/^test-resto-/);
    expect(res.body.subscription.status).toBe('essai');
  });

  it('/auth/me sans jeton → 401', () => request(app.getHttpServer()).get('/auth/me').expect(401));

  it('connexion : bon mot de passe → 200 + jeton (e-mail insensible à la casse)', async () => {
    const res = await request(app.getHttpServer()).post('/auth/login').send({ email: email.toUpperCase(), password }).expect(200);
    expect(res.body.accessToken).toEqual(expect.any(String));
    expect(res.body.user.role).toBe('gerant');
  });

  it('connexion : mauvais mot de passe et e-mail inconnu → même 401', async () => {
    const a = await request(app.getHttpServer()).post('/auth/login').send({ email, password: 'faux-mot-de-passe' }).expect(401);
    const b = await request(app.getHttpServer()).post('/auth/login').send({ email: `inconnu-${run}@test.servio.local`, password }).expect(401);
    expect(a.body.message).toBe(b.body.message);
  });

  it('compte désactivé → le jeton existant est refusé aussitôt', async () => {
    await prisma.user.update({ where: { email }, data: { active: false } });
    await request(app.getHttpServer()).get('/auth/me').set('Authorization', `Bearer ${token}`).expect(401);
    await prisma.user.update({ where: { email }, data: { active: true } });
  });
});
