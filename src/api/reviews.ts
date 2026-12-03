import { getSupabase } from '@/lib/supabase';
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
