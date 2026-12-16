/**
 * Crée (ou met à jour) le compte super-admin All-In-Tech à partir du fichier .env :
 *   ADMIN_EMAIL, ADMIN_PASSWORD (8 caractères minimum), ADMIN_NAME (facultatif).
 * Usage : npm run admin:create
 * Relancer la commande après avoir changé ADMIN_PASSWORD met le mot de passe à jour.
 *
 * Téléphone perdu (double authentification) : npm run admin:create -- --reset-2fa
 * supprime l'authentificateur de ce compte ; il sera reconfiguré à la prochaine connexion.
 * Réservé à qui a accès au serveur et au fichier .env.
 *
 * Déploiement (Render, sans terminal) : npm run admin:create -- --if-missing
 * crée le compte s'il n'existe pas encore, et ne touche à rien sinon (aucune session coupée à chaque déploiement).
 */
import 'dotenv/config';
import { PasswordHasher } from '@nestjs/authentication';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD ?? '';
const name = process.env.ADMIN_NAME?.trim() || 'Admin All-In-Tech';

const ifMissing = process.argv.includes('--if-missing');

if (!email || !/^\S+@\S+\.\S+$/.test(email) || password.length < 8) {
  if (ifMissing) {
    console.log('ADMIN_EMAIL / ADMIN_PASSWORD absents : création du super-admin ignorée.');
    process.exit(0);
  }
  console.error('Renseignez ADMIN_EMAIL (e-mail valide) et ADMIN_PASSWORD (8 caractères minimum) dans backend/.env.');
  process.exit(1);
}

const resetMfa = process.argv.includes('--reset-2fa');
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

try {
  const existing = await prisma.user.findUnique({ where: { email }, select: { role: true } });
  if (existing && ifMissing) {
    console.log(existing.role === 'super_admin' ? 'Compte super-admin déjà présent : rien à faire.' : `Le compte ${email} existe déjà (rôle « ${existing.role} ») : super-admin non créé.`);
  } else if (existing && existing.role !== 'super_admin') {
    console.error(`Ce compte existe déjà avec le rôle « ${existing.role} » : choisissez un autre ADMIN_EMAIL.`);
    process.exitCode = 1;
  } else {
    const passwordHash = await new PasswordHasher().hash(password);
    const user = await prisma.user.upsert({
      where: { email },
      create: { email, name, passwordHash, role: 'super_admin', restaurantId: null },
      // jetons existants refusés : le mot de passe vient d'être (re)défini depuis le serveur
      update: { name, passwordHash, active: true, mustChangePassword: false, sessionsRevokedAt: new Date() },
    });
    await prisma.loginAttempt.updateMany({ where: { email, success: false, cleared: false }, data: { cleared: true } });
    if (resetMfa) {
      await prisma.$transaction([
        prisma.mfaTotp.deleteMany({ where: { userId: user.id } }),
        prisma.mfaRecoveryCode.deleteMany({ where: { userId: user.id } }),
        prisma.mfaFailure.deleteMany({ where: { userId: user.id } }),
      ]);
      await prisma.auditLog.create({ data: { actorName: 'Serveur (admin:create)', action: 'user.reset_2fa', summary: `Double authentification réinitialisée depuis le serveur pour ${email}`, targetType: 'user', targetId: user.id } });
      console.log('Double authentification réinitialisée : elle sera reconfigurée à la prochaine connexion.');
    }
    console.log(`Compte super-admin prêt : ${email}`);
  }
} finally {
  await prisma.$disconnect();
}
