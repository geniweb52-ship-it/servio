import { z } from 'zod';

/** Types proposés par le formulaire d'inscription du frontend (src/app/inscription/page.tsx). */
export const RESTAURANT_TYPES = ['Restaurant', 'Fast-food', 'Maquis', 'Dibiterie', 'Café / salon de thé', 'Traiteur', 'Autre'] as const;

const email = z.string().trim().toLowerCase().pipe(z.email({ message: 'Adresse e-mail invalide.' }));

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Saisissez votre mot de passe.').max(200),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const registerSchema = z.object({
  restaurantName: z.string().trim().min(2, 'Indiquez le nom du restaurant.').max(80),
  type: z.enum(RESTAURANT_TYPES, { message: 'Type de restaurant inconnu.' }),
  city: z.string().trim().min(2, 'Indiquez la ville.').max(60),
  ownerName: z.string().trim().min(2, 'Indiquez votre nom.').max(80),
  phone: z
    .string()
    .trim()
    .refine((v) => v.replace(/\D/g, '').length >= 9, 'Numéro incomplet (9 chiffres).'),
  email,
  password: z.string().min(8, '8 caractères minimum.').max(200),
  // Pas d'offre à l'inscription : l'essai gratuit démarre, l'offre est choisie au moment de payer.
});
export type RegisterInput = z.infer<typeof registerSchema>;

const code = z.string().trim().regex(/^\d{6}$/, 'Le code fait 6 chiffres.');

/** Étape 2 de la connexion du super-admin (code de l'application d'authentification). */
export const mfaChallengeSchema = z.object({ challenge: z.string().min(20).max(200) });
export const mfaConfirmSchema = mfaChallengeSchema.extend({ code });
export const mfaVerifySchema = mfaChallengeSchema
  .extend({ code: code.optional(), recoveryCode: z.string().trim().min(6).max(40).optional() })
  .refine((v) => !!v.code !== !!v.recoveryCode, 'Saisissez le code à 6 chiffres ou un code de secours.');

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Saisissez votre mot de passe actuel.').max(200),
  newPassword: z.string().min(8, '8 caractères minimum.').max(200),
  /** Exigé pour le super-admin (code de son application d'authentification). */
  code: code.optional(),
});
