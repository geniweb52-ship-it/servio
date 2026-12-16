import { Test } from '@nestjs/testing';
import { INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { cleanupMfa, createMfaAdmin } from './helpers.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('Essai, demande d’offre et activation manuelle (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const run = Date.now().toString(36);
  const email = `abo-${run}@test.servio.local`;
  const adminEmail = `admin-${run}@test.servio.local`;
  let token = '';
  let adminToken = '';
  let restaurantId = '';
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PasswordHasher).useValue(new PasswordHasher({ logN: 10 }))
      .compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();
    prisma = app.get(PrismaService);

    const res = await http().post('/auth/register').send({
      restaurantName: `Abo Test ${run}`, type: 'Restaurant', city: 'Dakar', ownerName: 'Moussa Test',
      phone: '770000000', email, password: 'motdepasse-test-123',
    }).expect(201);
    token = res.body.accessToken;
    restaurantId = res.body.user.restaurantId;

    adminToken = (await createMfaAdmin(app, adminEmail)).token;
  });

  afterAll(async () => {
    await prisma.restaurant.deleteMany({ where: { id: restaurantId } });
    await prisma.user.deleteMany({ where: { email: adminEmail } });
    await cleanupMfa(prisma);
    await app.close();
  });

  const expireTrial = () => prisma.subscription.update({ where: { restaurantId }, data: { renewsAt: new Date(Date.now() - 60_000) } });

  it('pendant l’essai : accès normal, /auth/me indique active = true', async () => {
    await http().get('/restaurant').set('Authorization', `Bearer ${token}`).expect(200);
    const me = await http().get('/auth/me').set('Authorization', `Bearer ${token}`).expect(200);
    expect(me.body.subscription).toMatchObject({ status: 'essai', planId: null, active: true, blockedReason: null });
  });

  it('essai terminé : l’espace est bloqué (402) mais /auth/me reste lisible', async () => {
    await expireTrial();
    const res = await http().get('/restaurant').set('Authorization', `Bearer ${token}`).expect(402);
    expect(res.body).toMatchObject({ errorCode: 'subscription_inactive', reason: 'essai_termine' });
    const me = await http().get('/auth/me').set('Authorization', `Bearer ${token}`).expect(200);
    expect(me.body.subscription).toMatchObject({ active: false, blockedReason: 'essai_termine' });
  });

  it('le gérant demande une offre, même bloqué', async () => {
    const res = await http().post('/subscription/request').set('Authorization', `Bearer ${token}`).send({ planId: 'essentiel', cycle: 'mensuel' }).expect(200);
    expect(res.body).toMatchObject({ requestedPlanId: 'essentiel', requestedCycle: 'mensuel', active: false });
  });

  // Refusé dès l'authentification : l'espace admin exige un jeton obtenu avec la double authentification.
  it('un gérant ne peut pas utiliser l’espace admin (401)', () =>
    http().post(`/admin/restaurants/${restaurantId}/activate`).set('Authorization', `Bearer ${token}`).send({ planId: 'business', cycle: 'annuel', method: 'wave' }).expect(401));

  it('le super-admin voit la demande en tête de liste', async () => {
    const res = await http().get('/admin/restaurants').set('Authorization', `Bearer ${adminToken}`).expect(200);
    const row = res.body.items.find((r: { id: string }) => r.id === restaurantId);
    expect(row).toMatchObject({ owner: { email, name: 'Moussa Test' }, subscription: { requestedPlanId: 'essentiel', active: false } });
  });

  it('activation après paiement : abonnement actif 1 mois, facture payée, accès rétabli', async () => {
    const res = await http().post(`/admin/restaurants/${restaurantId}/activate`).set('Authorization', `Bearer ${adminToken}`)
      .send({ planId: 'essentiel', cycle: 'mensuel', method: 'wave' }).expect(200);
    expect(res.body.subscription).toMatchObject({ status: 'actif', planId: 'essentiel', active: true, requestedPlanId: null });
    expect(res.body.invoice).toMatchObject({ amount: 5000, status: 'payee', method: 'wave' });
    expect(res.body.invoice.number).toMatch(/^SRV-\d{4}-\d{5}$/);
    const days = (new Date(res.body.subscription.renewsAt).getTime() - Date.now()) / 86_400_000;
    expect(days).toBeGreaterThan(27);
    expect(days).toBeLessThan(32);

    await http().get('/restaurant').set('Authorization', `Bearer ${token}`).expect(200);
  });

  it('suspension : l’espace est de nouveau bloqué', async () => {
    await http().post(`/admin/restaurants/${restaurantId}/suspend`).set('Authorization', `Bearer ${adminToken}`).expect(200);
    const res = await http().get('/restaurant').set('Authorization', `Bearer ${token}`).expect(402);
    expect(res.body.reason).toBe('suspendu');
  });
});
