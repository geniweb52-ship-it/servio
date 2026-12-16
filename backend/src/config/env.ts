import { z } from 'zod';

/**
 * Variables d'environnement de l'API, validées au démarrage.
 * Une variable manquante ou invalide arrête l'API avec un message clair,
 * plutôt qu'une erreur obscure plus tard.
 */
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  /** Clé HMAC des jetons d'accès : 32 octets minimum (exigence HS256). */
  JWT_SECRET: z.string().refine((v) => Buffer.byteLength(v) >= 32, 'doit faire au moins 32 octets'),
  /** Durée de vie d'un jeton d'accès. Sans jeton de rafraîchissement, elle couvre un service complet. */
  JWT_TTL: z.string().default('12h'),
  /** Clé de chiffrement des secrets de double authentification (32 caractères aléatoires minimum). */
  MFA_ENCRYPTION_KEY: z.string().min(32, 'doit faire au moins 32 caractères aléatoires'),
  /**
   * Nombre de proxys devant l'API (Render : 1). Sans ce réglage, l'API voit l'adresse du proxy pour tous
   * les clients, et les limites anti-abus (commandes, mots de passe) s'appliqueraient à tout le monde à la fois.
   */
  TRUST_PROXY: z.coerce.number().int().min(0).max(5).default(0),
  /** Origines autorisées à appeler l'API, séparées par des virgules. */
  CORS_ORIGINS: z
    .string()
    .default('http://localhost:3000')
    .transform((v) => v.split(',').map((o) => o.trim()).filter(Boolean)),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(raw: Record<string, unknown>): Env {
  const result = envSchema.safeParse(raw);
  if (!result.success) {
    const details = result.error.issues.map((i) => `  - ${i.path.join('.')} : ${i.message}`).join('\n');
    throw new Error(`Configuration invalide (fichier .env) :\n${details}`);
  }
  return result.data;
}
