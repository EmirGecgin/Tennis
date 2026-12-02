import { getSupabase } from '@/lib/supabase';
import type { ServerSet } from '@/lib/score';

/** Maç kartında gereken kişi bilgisi. Engel ya da silinmiş hesapta `null` gelir. */
const PERSON = 'id, full_name, avatar_url, self_level, elo, trust_score';

const MATCH_COLUMNS = `
  id, request_id, type, status, scheduled_at, score, unfinished, winner,
  submitted_by, submitted_at, confirmed_by, confirmed_at, no_show_user, dispute_reason,
  cancelled_by, cancelled_at, player_a, player_b,
  a:profiles!matches_player_a_fkey (${PERSON}),
  b:profiles!matches_player_b_fkey (${PERSON}),
  court:courts (id, name, district)
`;

/** Listede gösterilen en eski kapanmış maç: 90 gün. */
const HISTORY_DAYS = 90;

/** Sunucunun verdiği, ekranın ayrı mesaj gösterdiği hatalar. */
export class MatchError extends Error {
  constructor(
    readonly reason:
      | 'invalidScore'
      | 'notAwaiting'
      | 'alreadySubmitted'
      | 'tooLate'
      | 'notScheduled'
      | 'reasonRequired'
      | 'unknown',
  ) {
    super(`Match action failed: ${reason}`);
    this.name = 'MatchError';
  }
}

function toMatchError(error: { code?: string; hint?: string | null }): MatchError {
  switch (error.hint) {
    case 'invalid_score':
      return new MatchError('invalidScore');
    case 'not_awaiting':
      return new MatchError('notAwaiting');
    case 'already_submitted':
      return new MatchError('alreadySubmitted');
    case 'too_late':
      return new MatchError('tooLate');
    case 'not_scheduled':
      return new MatchError('notScheduled');
    case 'reason_required':
      return new MatchError('reasonRequired');
    default:
      return new MatchError('unknown');
  }
}

/** Kullanıcının maçları (RLS yalnızca oynadıklarını verir): açık olanlar ve son 90 gün. */
export async function listMatches() {
  const since = new Date(Date.now() - HISTORY_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await getSupabase()
    .from('matches')
    .select(MATCH_COLUMNS)
    .or(`status.in.(scheduled,awaiting_result),scheduled_at.gte.${since}`)
    .order('scheduled_at', { ascending: false })
    .limit(200);
  if (error) throw error;
  return data;
}

export type Match = Awaited<ReturnType<typeof listMatches>>[number];

export async function getMatch(id: string): Promise<Match | null> {
  const { data, error } = await getSupabase()
    .from('matches')
    .select(MATCH_COLUMNS)
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

/** Teklifin maçı (kabul edilen teklifin detayından maça geçmek için). */
export async function getMatchIdForRequest(requestId: string): Promise<string | null> {
  const { data, error } = await getSupabase()
    .from('matches')
    .select('id')
    .eq('request_id', requestId)
    .maybeSingle();
  if (error) throw error;
  return data?.id ?? null;
}

export type SubmitResultInput = {
  matchId: string;
  /** Tekler maçında zorunlu; çiftler/antrenmanda boş bırakılabilir ("Oynadık"). */
  score: ServerSet[] | null;
  unfinished: boolean;
};

export async function submitResult({ matchId, score, unfinished }: SubmitResultInput) {
  const { error } = await getSupabase().rpc('submit_match_result', {
    match_id: matchId,
    score: score ?? undefined,
    unfinished,
  });
  if (error) throw toMatchError(error);
}

export async function respondToResult(
  matchId: string,
  action: 'confirm' | 'dispute',
  reason?: string,
) {
  const { error } = await getSupabase().rpc('respond_to_match_result', {
    match_id: matchId,
    action,
    reason,
  });
  if (error) throw toMatchError(error);
}

export async function reportNoShow(matchId: string) {
  const { error } = await getSupabase().rpc('report_no_show', { match_id: matchId });
  if (error) throw toMatchError(error);
}

export async function cancelMatch(matchId: string) {
  const { error } = await getSupabase().rpc('cancel_match', { match_id: matchId });
  if (error) throw toMatchError(error);
}

/** Bir oyuncunun tekler galibiyet/mağlubiyeti ve tamamlanan maç sayısı. */
export async function getPlayerStats(userId: string) {
  const { data, error } = await getSupabase().rpc('player_match_stats', { target: userId });
  if (error) throw error;
  return data[0] ?? { wins: 0, losses: 0, played: 0 };
}

export type PlayerStats = Awaited<ReturnType<typeof getPlayerStats>>;

/** Son tamamlanan maçlar; skor bakılan oyuncunun tarafından ("a" = oyuncu). */
export async function getRecentMatches(userId: string, maxCount = 10) {
  const { data, error } = await getSupabase().rpc('player_recent_matches', {
    target: userId,
    max_count: maxCount,
  });
  if (error) throw error;
  return data;
}

export type RecentMatch = Awaited<ReturnType<typeof getRecentMatches>>[number];

/** Oturumdaki kullanıcının Elo geçmişi, eskiden yeniye (RLS yalnızca kendisininkini verir). */
export async function getMyEloHistory() {
  const { data, error } = await getSupabase()
    .from('elo_history')
    .select('match_id, elo_before, elo_after, created_at')
    .order('created_at', { ascending: true })
    .limit(200);
  if (error) throw error;
  return data;
}

export type EloPoint = Awaited<ReturnType<typeof getMyEloHistory>>[number];
