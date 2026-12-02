/** Uygulamanın kullandığı alan tipleri. Veritabanında karşılığı olanlar üretilen tiplerden türer. */
import type { Database } from '@/types/database';

export type SelfLevel = Database['public']['Enums']['self_level'];
export type UserRole = Database['public']['Enums']['user_role'];

export type ProfileRow = Database['public']['Tables']['profiles']['Row'];

export type CourtSurface = Database['public']['Enums']['court_surface'];
export type CourtRow = Database['public']['Tables']['courts']['Row'];
export type CourtInsert = Database['public']['Tables']['courts']['Insert'];

/** `a` ve `b` setteki oyun sayıları; `tiebreak` oynandıysa tiebreak sayıları. */
export type SetScore = {
  a: number;
  b: number;
  tiebreak?: { a: number; b: number };
};
