import { Test } from '@nestjs/testing';
import { Controller, Get, INestApplication, StandardSchemaValidationPipe } from '@nestjs/common';
import { AuthenticationStorage, PasswordHasher, Public, TokenService } from '@nestjs/authentication';
import { authenticationStoreContract } from '@nestjs/authentication/testing';
import { ThrottlerStorage, ThrottlerStorageService } from '@nestjs/throttler';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/prisma/prisma.service.js';
import { PrismaMfaStore } from '../src/platform/prisma-mfa.store.js';
import { cleanupMfa, createMfaAdmin, currentStep, totp } from './helpers.js';

/** Route de test qui plante, pour vérifier que les erreurs 500 sont enregistrées. */
@Controller('test-boom')
class BoomController {
  @Public()
  @Get()
  boom() {
    throw new Error('TEST-BOOM panne simulée');
  }
}

describe('Espace super-admin : 2FA, comptes, restaurants, factures, sécurité, erreurs (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  const run = Date.now().toString(36);
  const mail = (n: string) => `${n}-${run}@test.servio.local`;
  const http = () => request(app.getHttpServer());
  const as = (token: string) => ({ Authorization: `Bearer ${token}` });
  const restaurantIds: string[] = [];
  const adminEmails: string[] = [];
  let admin: Awaited<ReturnType<typeof createMfaAdmin>>;
  let gerant = '';
  let restaurantId = '';
  let slug = '';
  let originalEssentiel = 0;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule], controllers: [BoomController] })
      .overrideProvider(PasswordHasher).useValue(new PasswordHasher({ logN: 10 }))
      .compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();
    prisma = app.get(PrismaService);

    adminEmails.push(mail('admin'));
    admin = await createMfaAdmin(app, mail('admin'));
    const res = await http().post('/auth/register').send({
      restaurantName: `Admin Resto ${run}`, type: 'Restaurant', city: 'Thiès', ownerName: 'Awa Gérante',
      phone: '771112233', email: mail('gerante'), password: 'motdepasse-test-123',
    }).expect(201);
    gerant = res.body.accessToken;
    restaurantId = res.body.user.restaurantId;
    restaurantIds.push(restaurantId);
    slug = (await prisma.restaurant.findUniqueOrThrow({ where: { id: restaurantId } })).slug;
    originalEssentiel = (await prisma.plan.findUniqueOrThrow({ where: { id: 'essentiel' } })).monthlyPrice;
  });

  // La limite de 10 connexions / minute / IP est testée ailleurs : on repart de zéro à chaque test.
  beforeEach(() => {
    const storage = app.get<ThrottlerStorageService>(ThrottlerStorage);
    storage.storage.clear();
    (storage as unknown as { hitExpirations: Map<string, unknown> }).hitExpirations.clear();
  });

  afterAll(async () => {
    await prisma.plan.update({ where: { id: 'essentiel' }, data: { monthlyPrice: originalEssentiel } });
    await prisma.restaurant.deleteMany({ where: { id: { in: restaurantIds } } });
    const admins = await prisma.user.findMany({ where: { email: { in: adminEmails } }, select: { id: true } });
    await prisma.auditLog.deleteMany({ where: { OR: [{ actorId: { in: admins.map((a) => a.id) } }, { restaurantId: { in: restaurantIds } }] } });
    await prisma.user.deleteMany({ where: { email: { in: adminEmails } } });
    await prisma.loginAttempt.deleteMany({ where: { email: { endsWith: '@test.servio.local' } } });
    await prisma.errorLog.deleteMany({ where: { message: { contains: 'TEST-' } } });
    await cleanupMfa(prisma);
    await app.close();
  });

  describe('stockage 2FA en base (contrat @nestjs/authentication)', () => {
    const cases = authenticationStoreContract(
      () => ({ mfa: new PrismaMfaStore(app.get(PrismaService), new AuthenticationStorage()) }),
      { contracts: ['mfa'], concurrent: true },
    );
    for (const c of cases) it(c.name, () => c.run());
  });

  it('connexion super-admin : mot de passe → configuration 2FA → codes de secours → code → accès admin', async () => {
    const email = mail('admin2');
    adminEmails.push(email);
    await prisma.user.create({ data: { email, name: 'Second admin', role: 'super_admin', passwordHash: await app.get(PasswordHasher).hash('admin-pass-123') } });

    const login = await http().post('/auth/login').send({ email, password: 'admin-pass-123' }).expect(200);
    expect(login.body).toMatchObject({ mfa: 'setup' });
    expect(login.body.accessToken).toBeUndefined();
    const challenge = login.body.challenge as string;

    // Pas de jeton tant que la 2FA n'est pas confirmée
    await http().post('/auth/mfa/verify').send({ challenge, code: '123456' }).expect(400);

    const setup = await http().post('/auth/mfa/setup').send({ challenge }).expect(200);
    expect(setup.body.uri).toMatch(/^otpauth:\/\/totp\/SERVIO/);
    const secret = setup.body.secret as string;
    const step = currentStep();

    await http().post('/auth/mfa/confirm').send({ challenge, code: totp(secret, step + 5) }).expect(400);
    const confirm = await http().post('/auth/mfa/confirm').send({ challenge, code: totp(secret, step - 1) }).expect(200);
    expect(confirm.body.recoveryCodes).toHaveLength(10);

    // Même code rejoué : refusé ; code suivant : accepté
    await http().post('/auth/mfa/verify').send({ challenge, code: totp(secret, step - 1) }).expect(401);
    const verify = await http().post('/auth/mfa/verify').send({ challenge, code: totp(secret, step) }).expect(200);
    expect(verify.body.user).toMatchObject({ email, role: 'super_admin' });
    await http().get('/admin/overview').set(as(verify.body.accessToken)).expect(200);

    // Connexion suivante : directement l'étape « code », et un code de secours fonctionne une seule fois
    const again = await http().post('/auth/login').send({ email, password: 'admin-pass-123' }).expect(200);
    expect(again.body.mfa).toBe('verify');
    const recoveryCode = confirm.body.recoveryCodes[0] as string;
    await http().post('/auth/mfa/verify').send({ challenge: again.body.challenge, recoveryCode }).expect(200);
    const third = await http().post('/auth/login').send({ email, password: 'admin-pass-123' }).expect(200);
    await http().post('/auth/mfa/verify').send({ challenge: third.body.challenge, recoveryCode }).expect(401);
  });

  it('un jeton super-admin sans double authentification est refusé sur /admin', async () => {
    const plain = (await app.get(TokenService).issue(admin.user.id).catch(() => null))?.accessToken;
    // Avec la 2FA activée, le serveur refuse même d'émettre un jeton sans code.
    expect(plain).toBeUndefined();
    await http().get('/admin/overview').set(as(admin.token)).expect(200);
    await http().get('/admin/overview').set(as(gerant)).expect(401);
  });

  it('verrouillage : 5 mauvais mots de passe bloquent l’adresse, le super-admin la débloque', async () => {
    const email = mail('gerante');
    for (let i = 0; i < 5; i++) await http().post('/auth/login').send({ email, password: 'mauvais-mot-de-passe' }).expect(401);
    const locked = await http().post('/auth/login').send({ email, password: 'motdepasse-test-123' }).expect(429);
    expect(locked.body.errorCode).toBe('login_locked');

    const sec = await http().get('/admin/security').set(as(admin.token)).expect(200);
    expect(sec.body.locked.map((l: { email: string }) => l.email)).toContain(email);
    expect(sec.body.admins.find((a: { email: string }) => a.email === mail('admin'))).toMatchObject({ mfaEnabled: true });

    await http().post('/admin/security/unlock').set(as(admin.token)).send({ email }).expect(200);
    await http().post('/auth/login').send({ email, password: 'motdepasse-test-123' }).expect(200);
  });

  it('comptes : mot de passe temporaire → changement obligatoire ; anciens jetons déconnectés', async () => {
    const users = await http().get(`/admin/users?q=${encodeURIComponent(mail('gerante'))}`).set(as(admin.token)).expect(200);
    const u = users.body.items[0];
    expect(u).toMatchObject({ email: mail('gerante'), role: 'gerant', restaurant: { id: restaurantId } });

    const reset = await http().post(`/admin/users/${u.id}/reset-password`).set(as(admin.token)).expect(200);
    const temp = reset.body.temporaryPassword as string;
    expect(temp).toMatch(/^\w{4}-\w{4}-\w{4}$/);
    await http().get('/auth/me').set(as(gerant)).expect(401); // ancien jeton refusé

    await new Promise((r) => setTimeout(r, 1100)); // les jetons sont datés à la seconde
    const login = await http().post('/auth/login').send({ email: mail('gerante'), password: temp }).expect(200);
    expect(login.body.user.mustChangePassword).toBe(true);
    const blocked = await http().get('/stock-items').set(as(login.body.accessToken)).expect(403);
    expect(blocked.body.errorCode).toBe('password_change_required');
    await http().post('/auth/password').set(as(login.body.accessToken)).send({ currentPassword: 'faux', newPassword: 'nouveau-pass-123' }).expect(400);
    const changed = await http().post('/auth/password').set(as(login.body.accessToken)).send({ currentPassword: temp, newPassword: 'nouveau-pass-123' }).expect(200);
    expect(changed.body.user.mustChangePassword).toBeUndefined();
    gerant = changed.body.accessToken;
    await http().get('/stock-items').set(as(gerant)).expect(200);
  });

  it('comptes : garde-fous (dernier gérant, soi-même) et désactivation immédiate', async () => {
    const users = await http().get(`/admin/users?q=${encodeURIComponent(mail('gerante'))}`).set(as(admin.token)).expect(200);
    const gerantId = users.body.items[0].id;
    await http().patch(`/admin/users/${gerantId}`).set(as(admin.token)).send({ active: false }).expect(409);
    await http().patch(`/admin/users/${gerantId}`).set(as(admin.token)).send({ role: 'manager' }).expect(409);
    await http().patch(`/admin/users/${admin.user.id}`).set(as(admin.token)).send({ active: false }).expect(400);

    const caissier = await prisma.user.create({ data: { restaurantId, email: mail('caissier'), name: 'Caissier', passwordHash: 'x', role: 'caissier' } });
    const token = (await app.get(TokenService).issue(caissier.id)).accessToken;
    await http().get('/tables').set(as(token)).expect(200);
    await http().patch(`/admin/users/${caissier.id}`).set(as(admin.token)).send({ active: false }).expect(200);
    await http().get('/tables').set(as(token)).expect(401);
  });

  it('mode support : lecture seule, avec un code 2FA frais, tracé dans le journal', async () => {
    await http().post(`/admin/restaurants/${restaurantId}/support-session`).set(as(admin.token)).send({ code: '000000' }).expect(400);
    const s = await http().post(`/admin/restaurants/${restaurantId}/support-session`).set(as(admin.token)).send({ code: admin.nextCode() }).expect(200);
    expect(s.body.user).toMatchObject({ role: 'gerant', restaurantId, support: { adminName: 'Admin test' } });
    const support = s.body.accessToken as string;

    await http().get('/stock-items').set(as(support)).expect(200);
    const me = await http().get('/auth/me').set(as(support)).expect(200);
    expect(me.body.restaurant.id).toBe(restaurantId);
    const denied = await http().post('/stock-items').set(as(support)).send({ name: 'X', unit: 'kg', category: 'X', quantity: 1, alertThreshold: 0, unitCost: 0 }).expect(403);
    expect(denied.body.errorCode).toBe('support_read_only');
    await http().get('/admin/overview').set(as(support)).expect(403); // le jeton de support ne donne pas l'espace admin

    const audit = await http().get(`/admin/audit?restaurantId=${restaurantId}&action=restaurant.support`).set(as(admin.token)).expect(200);
    expect(audit.body.items[0]).toMatchObject({ actorName: 'Admin test', restaurantName: `Admin Resto ${run}` });
  });

  it('restaurants : liste, fiche, prolongation d’essai, suspension / réactivation', async () => {
    const list = await http().get(`/admin/restaurants?q=${encodeURIComponent(`Admin Resto ${run}`)}`).set(as(admin.token)).expect(200);
    expect(list.body.items[0]).toMatchObject({ id: restaurantId, state: 'essai', owner: { email: mail('gerante') } });

    const before = await prisma.subscription.findUniqueOrThrow({ where: { restaurantId } });
    const ext = await http().post(`/admin/restaurants/${restaurantId}/extend`).set(as(admin.token)).send({ days: 7 }).expect(200);
    expect(new Date(ext.body.renewsAt).getTime() - before.renewsAt.getTime()).toBe(7 * 86_400_000);

    await http().post(`/admin/restaurants/${restaurantId}/suspend`).set(as(admin.token)).send({ reason: 'test' }).expect(200);
    await http().get('/tables').set(as(gerant)).expect(402);
    await http().post(`/admin/restaurants/${restaurantId}/reactivate`).set(as(admin.token)).expect(200);
    await http().get('/tables').set(as(gerant)).expect(200);

    await http().patch(`/admin/restaurants/${restaurantId}`).set(as(admin.token)).send({ phone: '770009988' }).expect(200);
    const detail = await http().get(`/admin/restaurants/${restaurantId}`).set(as(admin.token)).expect(200);
    expect(detail.body).toMatchObject({ state: 'essai', restaurant: { phone: '770009988' }, counts: { orders: 0 } });
    expect(detail.body.team.length).toBeGreaterThanOrEqual(1);
    expect(detail.body.audit.map((a: { action: string }) => a.action)).toEqual(expect.arrayContaining(['restaurant.extend', 'restaurant.suspend', 'restaurant.reactivate']));
  });

  it('factures : paiement validé, annulation avec motif, totaux et export CSV', async () => {
    const act = await http().post(`/admin/restaurants/${restaurantId}/activate`).set(as(admin.token)).send({ planId: 'essentiel', cycle: 'mensuel', method: 'orange_money' }).expect(200);
    const number = act.body.invoice.number as string;
    let inv = await http().get(`/admin/invoices?q=${number}`).set(as(admin.token)).expect(200);
    expect(inv.body.totals.paidAmount).toBe(act.body.invoice.amount);

    await http().post(`/admin/invoices/${act.body.invoice.id}/cancel`).set(as(admin.token)).send({ reason: 'Saisie en double' }).expect(200);
    await http().post(`/admin/invoices/${act.body.invoice.id}/cancel`).set(as(admin.token)).send({ reason: 'Encore' }).expect(409);
    inv = await http().get(`/admin/invoices?q=${number}`).set(as(admin.token)).expect(200);
    expect(inv.body.items[0]).toMatchObject({ status: 'annulee', cancelReason: 'Saisie en double' });
    expect(inv.body.totals.paidAmount).toBe(0);

    const csv = await http().get(`/admin/invoices/export?q=${number}`).set(as(admin.token)).expect(200);
    expect(csv.headers['content-type']).toContain('text/csv');
    expect(csv.text).toContain(number);
    expect(csv.text).toContain('Annulée');
  });

  it('offres : le prix modifié par All-In-Tech est celui que voient les restaurants', async () => {
    await http().patch('/admin/plans/essentiel').set(as(admin.token)).send({ monthlyPrice: 6000 }).expect(200);
    const plans = await http().get('/plans').expect(200);
    expect(plans.body.find((p: { id: string }) => p.id === 'essentiel').monthlyPrice).toBe(6000);
    await http().patch('/admin/plans/essentiel').set(as(admin.token)).send({ monthlyPrice: originalEssentiel }).expect(200);
  });

  it('archives : accès et mini-site bloqués, comptes déconnectés, restauration en « suspendu »', async () => {
    await http().post(`/admin/restaurants/${restaurantId}/archive`).set(as(admin.token)).send({ reason: 'Fermeture' }).expect(200);
    await http().get('/auth/me').set(as(gerant)).expect(401);
    await http().get(`/public/${slug}/menu`).expect(403);
    const list = await http().get(`/admin/restaurants?q=${encodeURIComponent(`Admin Resto ${run}`)}`).set(as(admin.token)).expect(200);
    expect(list.body.items).toHaveLength(0);
    const archived = await http().get(`/admin/restaurants?state=archive&q=${encodeURIComponent(`Admin Resto ${run}`)}`).set(as(admin.token)).expect(200);
    expect(archived.body.items[0]).toMatchObject({ id: restaurantId, state: 'archive' });

    await http().post(`/admin/restaurants/${restaurantId}/activate`).set(as(admin.token)).send({ planId: 'pro', cycle: 'mensuel', method: 'wave' }).expect(409);
    await http().post(`/admin/restaurants/${restaurantId}/restore`).set(as(admin.token)).expect(200);
    const detail = await http().get(`/admin/restaurants/${restaurantId}`).set(as(admin.token)).expect(200);
    expect(detail.body.state).toBe('suspendu');
  });

  it('erreurs : les 500 de l’API et les erreurs d’écran sont regroupées, résolues, rouvertes', async () => {
    await http().get('/test-boom').expect(500);
    await http().get('/test-boom').expect(500);
    await http().post('/client-errors').send({ message: `TEST-ECRAN ${run}`, url: 'https://servio.app/dashboard?token=secret' }).expect(204);
    await new Promise((r) => setTimeout(r, 200)); // l'enregistrement des 500 est asynchrone

    let errors = await http().get('/admin/errors').set(as(admin.token)).expect(200);
    const boom = errors.body.items.find((e: { message: string }) => e.message.includes('TEST-BOOM'));
    expect(boom).toMatchObject({ source: 'api', status: 500, path: '/test-boom', count: 2 });
    expect(boom.stack).toBeUndefined();
    const screen = errors.body.items.find((e: { message: string }) => e.message === `TEST-ECRAN ${run}`);
    expect(screen).toMatchObject({ source: 'web', path: '/dashboard' }); // jamais la chaîne de requête

    const full = await http().get(`/admin/errors/${boom.id}`).set(as(admin.token)).expect(200);
    expect(full.body.stack).toContain('TEST-BOOM');
    await http().post(`/admin/errors/${boom.id}/resolve`).set(as(admin.token)).expect(200);
    errors = await http().get('/admin/errors').set(as(admin.token)).expect(200);
    expect(errors.body.items.some((e: { id: string }) => e.id === boom.id)).toBe(false);
    await http().get('/test-boom').expect(500); // l'erreur revient → rouverte
    await new Promise((r) => setTimeout(r, 200));
    errors = await http().get('/admin/errors').set(as(admin.token)).expect(200);
    expect(errors.body.items.find((e: { id: string }) => e.id === boom.id)).toMatchObject({ count: 3, resolvedAt: null });
  });

  it('vue d’ensemble, système, nouvel admin', async () => {
    const o = await http().get('/admin/overview').set(as(admin.token)).expect(200);
    expect(o.body).toMatchObject({ restaurants: expect.any(Object), revenue: expect.any(Object), health: expect.any(Object) });
    expect(o.body.signups).toHaveLength(8);
    const sys = await http().get('/admin/system').set(as(admin.token)).expect(200);
    expect(sys.body.database).toMatchObject({ status: 'up' });
    expect(sys.body.database.migrations[0].name).toMatch(/^\d{14}_/);

    const email = mail('admin3');
    adminEmails.push(email);
    const created = await http().post('/admin/admins').set(as(admin.token)).send({ name: 'Troisième admin', email }).expect(201);
    expect(created.body.temporaryPassword).toMatch(/^\w{4}-\w{4}-\w{4}$/);
    const login = await http().post('/auth/login').send({ email, password: created.body.temporaryPassword }).expect(200);
    expect(login.body.mfa).toBe('setup'); // 2FA obligatoire dès la première connexion
  });
});
