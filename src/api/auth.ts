import type { Session } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';

import { forgetPushToken } from '@/api/push';
import { parseAuthCallback } from '@/lib/oauth';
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

/** Google hesabı seçilmeden tarayıcı kapatıldı: hata değil, vazgeçme. */
export class SignInCancelled extends Error {
  constructor() {
    super('Sign-in cancelled.');
    this.name = 'SignInCancelled';
  }
}

/** Google ile giriş: sistem tarayıcısında hesap seçilir, dönen kodla oturum açılır. */
export async function signInWithGoogle(): Promise<void> {
  const redirectTo = Linking.createURL('auth/callback');
  const supabase = getSupabase();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error) throw error;

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);
  if (result.type !== 'success') throw new SignInCancelled();

  const callback = parseAuthCallback(result.url);
  if (callback.kind === 'error') throw new Error(callback.message);
  if (callback.kind === 'none') throw new Error('Sign-in callback had no code.');

  const exchanged = await supabase.auth.exchangeCodeForSession(callback.code);
  if (exchanged.error) throw exchanged.error;
}

export async function signOut(): Promise<void> {
  // Önce bu telefonun push adresi hesaptan çözülür (oturum hâlâ açıkken).
  await forgetPushToken();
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
