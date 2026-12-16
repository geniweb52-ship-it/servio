import { randomInt } from 'node:crypto';

/** Mot de passe temporaire lisible (sans 0/O, 1/l/I), à communiquer de vive voix ou par WhatsApp. */
export function temporaryPassword(): string {
  const alphabet = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  const part = () => Array.from({ length: 4 }, () => alphabet[randomInt(alphabet.length)]).join('');
  return `${part()}-${part()}-${part()}`;
}
