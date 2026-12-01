import type { Session } from '@supabase/supabase-js';

import { getSupabase } from '@/lib/supabase';
import { isSupabaseConfigured } from '@/lib/supabase-config';

export type AuthUser = { id: string; email: string | null };

const toUser = (session: Session | null): AuthUser | null =>
  session ? { id: session.user.id, email: session.user.email ?? null } : null;

/** E-postaya giriş kodu gönderir; hesap yoksa oluşturulur. */
export async function requestEmailCode(email: string): Promise<void> {
  const { error } = await getSupabase().auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true },
  });
  if (error) throw error;
}

export async function verifyEmailCode(email: string, code: string): Promise<void> {
  const { error } = await getSupabase().auth.verifyOtp({ email, token: code, type: 'email' });
  if (error) throw error;
}

export async function signOut(): Promise<void> {
  // Sunucuya ulaşılamasa da cihazdaki oturum kapanır.
  const { error } = await getSupabase().auth.signOut({ scope: 'local' });
  if (error) throw error;
}

/** Oturum durumunu (açılıştaki kayıtlı oturum dahil) bildirir; aboneliği bitiren fonksiyon döner. */
export function subscribeToAuth(listener: (user: AuthUser | null) => void): () => void {
  if (!isSupabaseConfigured) {
    listener(null);
    return () => {};
  }
  const { data } = getSupabase().auth.onAuthStateChange((_event, session) => {
    listener(toUser(session));
  });
  return () => data.subscription.unsubscribe();
}
