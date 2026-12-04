import Constants from 'expo-constants';
import { Platform } from 'react-native';

import { getSupabase } from '@/lib/supabase';

export type MySuspension = { until: string; reason: string | null };

/** Askı bittiyse ya da yoksa `null`. Neden yalnızca askıdaki kişiye kendi askısı için döner. */
export async function getMySuspension(): Promise<MySuspension | null> {
  const { data, error } = await getSupabase().rpc('my_suspension');
  if (error) throw error;
  const row = data?.[0];
  return row ? { until: row.suspended_until, reason: row.reason ?? null } : null;
}

export const FEEDBACK_MIN = 5;
export const FEEDBACK_MAX = 1000;

export class FeedbackError extends Error {
  constructor(readonly reason: 'rateLimited' | 'unknown') {
    super(`Feedback failed: ${reason}`);
  }
}

/** Askıdaki kişi de yazabilir ("Bize yaz"); günde en fazla 5. */
export async function sendFeedback(body: string): Promise<void> {
  const platform = Platform.OS === 'ios' || Platform.OS === 'android' ? Platform.OS : 'web';
  const { error } = await getSupabase()
    .from('feedback')
    .insert({
      body: body.trim(),
      app_version: Constants.expoConfig?.version ?? null,
      platform,
    });
  if (error) throw new FeedbackError(error.hint === 'rate_limited' ? 'rateLimited' : 'unknown');
}
