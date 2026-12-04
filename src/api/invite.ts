import { getSupabase } from '@/lib/supabase';

export type MyInvite = { code: string; invitedCount: number };

/** Kendi davet kodun ve kodunla katılanların sayısı (karar 7: ödül yok, yalnızca sayım). */
export async function getMyInvite(): Promise<MyInvite | null> {
  const { data, error } = await getSupabase().rpc('my_invite');
  if (error) throw error;
  const row = data?.[0];
  return row ? { code: row.code, invitedCount: row.invited_count } : null;
}

export type InviteErrorReason = 'notFound' | 'self' | 'tooLate' | 'alreadyUsed' | 'unknown';

export class InviteError extends Error {
  constructor(readonly reason: InviteErrorReason) {
    super(`Invite code failed: ${reason}`);
  }
}

const HINTS: Record<string, InviteErrorReason> = {
  not_found: 'notFound',
  self: 'self',
  too_late: 'tooLate',
  already_used: 'alreadyUsed',
};

/** Profil oluştuktan sonra 7 gün içinde, bir kez kullanılır. */
export async function redeemInviteCode(code: string): Promise<void> {
  const { error } = await getSupabase().rpc('redeem_invite_code', { code });
  if (error) throw new InviteError(HINTS[error.hint ?? ''] ?? 'unknown');
}
