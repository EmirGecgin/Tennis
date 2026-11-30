/**
 * Güven puanı rozet eşikleri (ROADMAP Bölüm 7). Puanın kendisi sunucuda hesaplanır;
 * burada yalnızca nasıl gösterileceği belirlenir.
 */
export const TRUST_RELIABLE_MIN = 90;
export const TRUST_WARNING_BELOW = 60;

export type TrustTier = 'reliable' | 'standard' | 'warning';

export function trustTier(score: number): TrustTier {
  if (score >= TRUST_RELIABLE_MIN) return 'reliable';
  if (score < TRUST_WARNING_BELOW) return 'warning';
  return 'standard';
}
