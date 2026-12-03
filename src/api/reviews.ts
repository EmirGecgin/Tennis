import { getSupabase } from '@/lib/supabase';
import type { ReviewInput } from '@/lib/validation/review';
import type { CoachReview } from '@/types/domain';

/** Bir hocanın en fazla bu kadar yorumu çekilir; puan dağılımı bunlardan hesaplanır. */
const REVIEW_LIMIT = 200;

const REVIEW_COLUMNS =
  'id, author_id, rating, comment, created_at, updated_at, author:profiles!reviews_author_id_fkey(full_name, avatar_url)';

/** En yeniden eskiye. Yazarıyla ya da hocayla aranızda engel olan yorumlar RLS ile gelmez. */
export async function listReviews(coachId: string): Promise<CoachReview[]> {
  const { data, error } = await getSupabase()
    .from('reviews')
    .select(REVIEW_COLUMNS)
    .eq('coach_id', coachId)
    .order('created_at', { ascending: false })
    .limit(REVIEW_LIMIT);
  if (error) throw error;
  return data;
}

/** Oturumdaki kullanıcı bu hocaya yorum yazabilir mi (hoca sohbette yanıt vermiş olmalı). */
export async function canReviewCoach(coachId: string): Promise<boolean> {
  const { data, error } = await getSupabase().rpc('can_review_coach', { coach: coachId });
  if (error) throw error;
  return data;
}

export type ReviewErrorReason = 'notAllowed' | 'unknown';

export class ReviewError extends Error {
  constructor(readonly reason: ReviewErrorReason) {
    super(reason);
    this.name = 'ReviewError';
  }
}

/**
 * Yorumu yazar ya da düzenler (kişi başı tek). Yazar sunucuda oturumdan gelir; kural
 * (hoca yanıt vermiş olmalı) RLS'te denetlenir.
 */
export async function saveReview(
  coachId: string,
  existingId: string | null,
  input: ReviewInput,
): Promise<void> {
  const columns = { rating: input.rating, comment: input.comment };
  const { error } = existingId
    ? await getSupabase().from('reviews').update(columns).eq('id', existingId)
    : await getSupabase()
        .from('reviews')
        .insert({ coach_id: coachId, ...columns });
  if (error) throw new ReviewError(error.code === '42501' ? 'notAllowed' : 'unknown');
}

export async function deleteReview(id: string): Promise<void> {
  const { error } = await getSupabase().from('reviews').delete().eq('id', id);
  if (error) throw new ReviewError('unknown');
}
