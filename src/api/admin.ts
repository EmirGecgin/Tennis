import { getSupabase } from '@/lib/supabase';
import type { Database } from '@/types/database';

type Functions = Database['public']['Functions'];
type Rows<Name extends keyof Functions> = Functions[Name]['Returns'] extends (infer Row)[]
  ? Row
  : never;

/**
 * Üretilen tipler fonksiyon dönüşlerindeki her kolonu dolu sayar; sol birleştirmeden gelen ya da
 * isteğe bağlı alanlar gerçekte boş olabilir.
 */
type WithNull<Row, Keys extends keyof Row> = Omit<Row, Keys> & { [K in Keys]: Row[K] | null };

export type ReportStatus = Database['public']['Enums']['report_status'];
export type AdminCounts = Rows<'admin_counts'>;
export type AdminReport = WithNull<
  Rows<'admin_reports'>,
  | 'details'
  | 'reporter_id'
  | 'reporter_name'
  | 'target_user_id'
  | 'target_user_name'
  | 'target_text'
  | 'target_image'
  | 'target_rating'
  | 'resolution_note'
  | 'resolved_at'
>;
export type AdminCoach = WithNull<
  Rows<'admin_pending_coaches'>,
  'avatar_url' | 'verification_requested_at'
>;
export type AdminCourt = WithNull<
  Rows<'admin_pending_courts'>,
  | 'address'
  | 'court_count'
  | 'phone'
  | 'website'
  | 'submission_note'
  | 'submitted_by'
  | 'submitter_name'
>;
export type AdminDispute = WithNull<
  Rows<'admin_disputed_matches'>,
  | 'court_name'
  | 'player_a'
  | 'player_a_name'
  | 'player_b'
  | 'player_b_name'
  | 'score'
  | 'winner'
  | 'submitted_by'
  | 'submitted_at'
  | 'no_show_user'
  | 'dispute_reason'
>;
export type AdminUser = WithNull<
  Rows<'admin_users'>,
  'avatar_url' | 'suspended_until' | 'suspension_reason'
>;
export type AdminFeedback = WithNull<
  Rows<'admin_feedback'>,
  'user_id' | 'full_name' | 'app_version' | 'platform'
>;

/** Bütün admin fonksiyonları sunucuda `assert_admin()` ile korunur; burası yalnızca çağırır. */
async function call<T>(promise: PromiseLike<{ data: T | null; error: unknown }>): Promise<T> {
  const { data, error } = await promise;
  if (error) throw error;
  return data as T;
}

export async function getAdminCounts(): Promise<AdminCounts> {
  const rows = await call(getSupabase().rpc('admin_counts'));
  return (
    rows[0] ?? {
      open_reports: 0,
      pending_coaches: 0,
      pending_courts: 0,
      disputed_matches: 0,
      feedback_7d: 0,
    }
  );
}

export function listAdminReports(status: ReportStatus): Promise<AdminReport[]> {
  return call<AdminReport[]>(getSupabase().rpc('admin_reports', { report_status: status }));
}

/** `remove`: mesaj ve yorum silinir, hoca ilanı listeden kalkar; kullanıcı şikâyetinde yalnızca kapanır. */
export async function resolveReport(input: {
  reportId: string;
  action: 'dismiss' | 'remove';
  note?: string;
}) {
  await call(
    getSupabase().rpc('admin_resolve_report', {
      report: input.reportId,
      action: input.action,
      note: input.note?.trim() || undefined,
    }),
  );
}

export async function setCoachHidden(input: { coachId: string; hidden: boolean }) {
  await call(
    getSupabase().rpc('admin_set_coach_hidden', { coach: input.coachId, hidden: input.hidden }),
  );
}

export function listPendingCoaches(): Promise<AdminCoach[]> {
  return call<AdminCoach[]>(getSupabase().rpc('admin_pending_coaches'));
}

/** Ret notu hocaya gösterilir. */
export async function reviewCoach(input: { coachId: string; approve: boolean; note?: string }) {
  await call(
    getSupabase().rpc('review_coach_verification', {
      coach: input.coachId,
      approve: input.approve,
      note: input.note?.trim() || undefined,
    }),
  );
}

export function listPendingCourts(): Promise<AdminCourt[]> {
  return call<AdminCourt[]>(getSupabase().rpc('admin_pending_courts'));
}

/** Onay: kort listede görünür. Ret: öneri silinir. */
export async function reviewCourt(input: { courtId: string; approve: boolean }) {
  await call(
    getSupabase().rpc('admin_review_court', { court: input.courtId, approve: input.approve }),
  );
}

export function listDisputedMatches(): Promise<AdminDispute[]> {
  return call<AdminDispute[]>(getSupabase().rpc('admin_disputed_matches'));
}

/** `confirm`: sonuç geçerli. `void`: maç iptal, Elo işlendiyse geri alınır. */
export async function resolveDispute(input: { matchId: string; outcome: 'confirm' | 'void' }) {
  await call(
    getSupabase().rpc('admin_resolve_dispute', {
      target_match: input.matchId,
      outcome: input.outcome,
    }),
  );
}

/** Sunucu 2 harften kısa aramada boş döner. */
export function searchUsers(query: string): Promise<AdminUser[]> {
  return call<AdminUser[]>(getSupabase().rpc('admin_users', { query }));
}

export async function suspendUser(input: { userId: string; until: string; reason: string }) {
  await call(
    getSupabase().rpc('admin_suspend_user', {
      target: input.userId,
      until: input.until,
      reason: input.reason.trim(),
    }),
  );
}

export async function unsuspendUser(userId: string) {
  await call(getSupabase().rpc('admin_unsuspend_user', { target: userId }));
}

export function listFeedback(): Promise<AdminFeedback[]> {
  return call<AdminFeedback[]>(getSupabase().rpc('admin_feedback'));
}
