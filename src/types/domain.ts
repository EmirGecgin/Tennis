/**
 * Arayüz bileşenlerinin kullandığı geçici alan tipleri.
 * İlgili tablolar eklendiğinde (Faz 1, 2, 4) bunlar `types/database.ts` içindeki
 * üretilmiş enum'lardan türetilecek; elle ikinci bir tanım tutulmayacak.
 */
export type SelfLevel = 'beginner' | 'intermediate' | 'advanced' | 'pro';

export type CourtSurface = 'hard' | 'clay' | 'grass' | 'carpet';

/** `a` ve `b` setteki oyun sayıları; `tiebreak` oynandıysa tiebreak sayıları. */
export type SetScore = {
  a: number;
  b: number;
  tiebreak?: { a: number; b: number };
};
