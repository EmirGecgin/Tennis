import type { SetScore } from '@/types/domain';

export type Side = 'a' | 'b';

/** Alınan set sayısına göre önde olan taraf; eşitse `null`. Sonucu sunucu belirler. */
export function leadingSide(sets: readonly SetScore[]): Side | null {
  const balance = sets.reduce((total, set) => total + Math.sign(set.a - set.b), 0);
  if (balance === 0) return null;
  return balance > 0 ? 'a' : 'b';
}
