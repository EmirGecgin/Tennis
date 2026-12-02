import { getSupabase } from '@/lib/supabase';
import { levelRange, type RequestInput } from '@/lib/validation/request';

/** Teklif kartında gereken kişi bilgisi. Engel varsa RLS yüzünden `null` gelir. */
const PERSON = 'id, full_name, avatar_url, self_level, elo, trust_score';

const REQUEST_COLUMNS = `
  id, type, status, proposed_times, message, level_min, level_max, city, district,
  accepted_time, responded_at, created_at, from_user, to_user, accepted_by,
  sender:profiles!match_requests_from_user_fkey (${PERSON}),
  recipient:profiles!match_requests_to_user_fkey (${PERSON}),
  court:courts (id, name, district)
`;

/** Bu ekranda gösterilen en eski kapanmış teklif: 30 gün. */
const HISTORY_DAYS = 30;

/** Yanıt beklenen durumlar için ayrı hata türleri: ekran uygun mesajı seçer. */
export class RequestError extends Error {
  constructor(
    readonly reason:
      'pendingLimit' | 'duplicate' | 'blocked' | 'invalidTimes' | 'notPending' | 'unknown',
  ) {
    super(`Match request failed: ${reason}`);
    this.name = 'RequestError';
  }
}

function toRequestError(error: { code?: string; hint?: string | null }): RequestError {
  if (error.hint === 'pending_limit') return new RequestError('pendingLimit');
  if (error.hint === 'not_pending') return new RequestError('notPending');
  if (error.hint === 'invalid_times' || error.hint === 'invalid_time') {
    return new RequestError('invalidTimes');
  }
  if (error.code === '23505') return new RequestError('duplicate');
  if (error.code === '42501') return new RequestError('blocked');
  return new RequestError('unknown');
}

/**
 * Kullanıcının gördüğü bütün teklifler: gelen, giden, kabul ettiği ve şehrindeki açık
 * ilanlar (RLS ayırır). Kapanmış olanlardan yalnızca son 30 gün.
 */
export async function listRequests() {
  const since = new Date(Date.now() - HISTORY_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await getSupabase()
    .from('match_requests')
    .select(REQUEST_COLUMNS)
    .or(`status.eq.pending,created_at.gte.${since}`)
    .order('created_at', { ascending: false })
    .limit(200);
  if (error) throw error;
  return data;
}

export type MatchRequest = Awaited<ReturnType<typeof listRequests>>[number];

export async function getRequest(id: string): Promise<MatchRequest | null> {
  const { data, error } = await getSupabase()
    .from('match_requests')
    .select(REQUEST_COLUMNS)
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function createRequest(input: RequestInput): Promise<string> {
  const range = input.toUser ? { min: null, max: null } : levelRange(input.levels);
  const { data, error } = await getSupabase()
    .from('match_requests')
    .insert({
      to_user: input.toUser,
      type: input.type,
      proposed_times: input.times,
      court_id: input.courtId,
      message: input.message || null,
      level_min: range.min,
      level_max: range.max,
      city: input.city,
      district: input.district,
    })
    .select('id')
    .single();
  if (error) throw toRequestError(error);
  return data.id;
}

/** Kabulde açılan sohbetin kimliğini döner; ret ve iptalde `null`. */
export async function respondToRequest(
  id: string,
  action: 'accept' | 'decline' | 'cancel',
  chosenTime?: string,
): Promise<string | null> {
  const { data, error } = await getSupabase().rpc('respond_to_match_request', {
    request_id: id,
    action,
    chosen_time: chosenTime,
  });
  if (error) throw toRequestError(error);
  return data;
}
