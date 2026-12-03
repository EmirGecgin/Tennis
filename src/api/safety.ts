import { getSupabase } from '@/lib/supabase';
import type { Database } from '@/types/database';

export type ReportReason = Database['public']['Enums']['report_reason'];
export type ReportTarget = 'user' | 'coach' | 'message' | 'review';

export const REPORT_REASONS: readonly ReportReason[] = [
  'harassment',
  'fake_profile',
  'no_show',
  'inappropriate_photo',
  'spam',
  'other',
];
export const REPORT_DETAILS_MAX = 500;

export async function blockUser(userId: string): Promise<void> {
  const { error } = await getSupabase().from('blocks').insert({ blocked_id: userId });
  // Zaten engelliyse sorun yok.
  if (error && error.code !== '23505') throw error;
}

export async function unblockUser(userId: string): Promise<void> {
  const { error } = await getSupabase().from('blocks').delete().eq('blocked_id', userId);
  if (error) throw error;
}

export async function listBlockedUsers() {
  const { data, error } = await getSupabase().rpc('my_blocked_users');
  if (error) throw error;
  return data;
}

export type BlockedUser = Awaited<ReturnType<typeof listBlockedUsers>>[number];

export class ReportError extends Error {
  constructor(readonly reason: 'duplicate' | 'unknown') {
    super(`Report failed: ${reason}`);
    this.name = 'ReportError';
  }
}

export async function report(input: {
  targetType: ReportTarget;
  targetId: string;
  reason: ReportReason;
  details: string;
}): Promise<void> {
  const { error } = await getSupabase()
    .from('reports')
    .insert({
      target_type: input.targetType,
      target_id: input.targetId,
      reason: input.reason,
      details: input.details.trim() || null,
    });
  if (error) throw new ReportError(error.code === '23505' ? 'duplicate' : 'unknown');
}
