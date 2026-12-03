/** Uygulamanın kullandığı alan tipleri. Veritabanında karşılığı olanlar üretilen tiplerden türer. */
import type { Database } from '@/types/database';

export type SelfLevel = Database['public']['Enums']['self_level'];
export type UserRole = Database['public']['Enums']['user_role'];

export type ProfileRow = Database['public']['Tables']['profiles']['Row'];

export type CourtSurface = Database['public']['Enums']['court_surface'];
export type CourtRow = Database['public']['Tables']['courts']['Row'];
export type CourtInsert = Database['public']['Tables']['courts']['Insert'];
/** Liste ve haritada kullanılan kort bilgisi (öneri notu ve zaman damgaları hariç). */
export type CourtSummary = Omit<
  CourtRow,
  'submission_note' | 'submitted_by' | 'created_at' | 'updated_at'
>;

/**
 * `a` ve `b` setteki oyun sayıları; `tiebreak` 7–6 setinde tiebreak sayıları.
 * `matchTiebreak`: 3. set yerine oynanan 10'luk tiebreak; `a` ve `b` o zaman puanlardır.
 */
export type SetScore = {
  a: number;
  b: number;
  tiebreak?: { a: number; b: number };
  matchTiebreak?: boolean;
};

export type MatchStatus = Database['public']['Enums']['match_status'];
export type MatchType = Database['public']['Enums']['match_request_type'];

export type CoachProfileRow = Database['public']['Tables']['coach_profiles']['Row'];
export type CoachVerificationStatus = Database['public']['Enums']['coach_verification_status'];

/** Hocalar listesindeki satır: ilan + hocanın adı, fotoğrafı ve şehri. */
export type CoachListing = Pick<
  CoachProfileRow,
  | 'user_id'
  | 'headline'
  | 'price_min'
  | 'price_max'
  | 'districts'
  | 'gallery'
  | 'verification_status'
  | 'listed_until'
  | 'is_featured_until'
  | 'rating_avg'
  | 'rating_count'
  | 'created_at'
> & { profile: Pick<ProfileRow, 'full_name' | 'avatar_url' | 'city'> };

/** Hoca detayı: başkasına açık ilan alanları + hocanın adı, fotoğrafı, şehri, seviyesi. */
export type CoachDetail = Pick<
  CoachProfileRow,
  | 'user_id'
  | 'headline'
  | 'description'
  | 'price_min'
  | 'price_max'
  | 'districts'
  | 'certifications'
  | 'gallery'
  | 'verification_status'
  | 'is_listed'
  | 'is_featured_until'
  | 'rating_avg'
  | 'rating_count'
  | 'created_at'
> & { profile: Pick<ProfileRow, 'full_name' | 'avatar_url' | 'city' | 'self_level'> };

export type ReviewRow = Database['public']['Tables']['reviews']['Row'];

/** Hoca detayındaki yorum: yazarın adı ve fotoğrafıyla (engelli yazar RLS ile gelmez). */
export type CoachReview = Pick<
  ReviewRow,
  'id' | 'author_id' | 'rating' | 'comment' | 'created_at' | 'updated_at'
> & { author: Pick<ProfileRow, 'full_name' | 'avatar_url'> | null };

/** Bildirim merkezi satırı (Faz 6A). `payload` türüne göre id'ler ve metin parametreleri taşır. */
export type NotificationKind = Database['public']['Enums']['notification_kind'];
export type NotificationRow = Pick<
  Database['public']['Tables']['notifications']['Row'],
  'id' | 'kind' | 'read_at' | 'created_at'
> & { payload: Record<string, unknown> };
