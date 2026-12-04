import { getSupabase } from '@/lib/supabase';
import type { NotificationRow } from '@/types/domain';

/** Bildirim merkezinde gösterilen en fazla satır (60 günden eskiler zaten silinir). */
export const NOTIFICATION_LIST_LIMIT = 50;

export async function listNotifications(): Promise<NotificationRow[]> {
  const { data, error } = await getSupabase()
    .from('notifications')
    .select('id, kind, payload, read_at, created_at')
    .order('created_at', { ascending: false })
    .limit(NOTIFICATION_LIST_LIMIT);
  if (error) throw error;
  return (data ?? []).map((row) => ({
    ...row,
    payload: (row.payload ?? {}) as Record<string, unknown>,
  }));
}

export async function countUnreadNotifications(): Promise<number> {
  const { count, error } = await getSupabase()
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .is('read_at', null);
  if (error) throw error;
  return count ?? 0;
}

/** Bildirime dokunulunca okundu işaretlenir (push ve bildirim merkezi ortak). */
export async function markNotificationRead(id: string) {
  const { error } = await getSupabase()
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .eq('id', id)
    .is('read_at', null);
  if (error) throw error;
}

/** RLS yalnızca kendi bildirimlerini günceller. */
export async function markAllNotificationsRead() {
  const { error } = await getSupabase()
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .is('read_at', null);
  if (error) throw error;
}

export type NotificationPrefs = {
  requests: boolean;
  messages: boolean;
  matches: boolean;
  coach: boolean;
};

/** Kayıt yoksa hepsi açık sayılır (veritabanındaki varsayılan). */
export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  requests: true,
  messages: true,
  matches: true,
  coach: true,
};

export async function getNotificationPrefs(userId: string): Promise<NotificationPrefs> {
  const { data, error } = await getSupabase()
    .from('profile_private')
    .select('notify_requests, notify_messages, notify_matches, notify_coach')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return DEFAULT_NOTIFICATION_PREFS;
  return {
    requests: data.notify_requests,
    messages: data.notify_messages,
    matches: data.notify_matches,
    coach: data.notify_coach,
  };
}

export async function setNotificationPrefs(prefs: NotificationPrefs) {
  const { error } = await getSupabase().rpc('set_notification_prefs', prefs);
  if (error) throw error;
}
