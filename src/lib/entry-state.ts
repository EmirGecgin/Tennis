import { isSuspended } from '@/lib/suspension';

export type EntryState = 'loading' | 'signedOut' | 'error' | 'onboarding' | 'suspended' | 'member';

type EntryInput = {
  sessionReady: boolean;
  signedIn: boolean;
  /** `undefined`: henüz bilinmiyor; `null`: profil yok. */
  profile: { suspended_until?: string | null } | null | undefined;
  profileFailed: boolean;
  now?: Date;
};

/**
 * Uygulamanın giriş durumu. Eldeki profil, sonradan gelen yenileme hatasından önceliklidir.
 * Askıdaki üye yalnızca askı ekranını görür (karar 5).
 */
export function entryState({
  sessionReady,
  signedIn,
  profile,
  profileFailed,
  now = new Date(),
}: EntryInput): EntryState {
  if (!sessionReady) return 'loading';
  if (!signedIn) return 'signedOut';
  if (profile) return isSuspended(profile.suspended_until, now) ? 'suspended' : 'member';
  if (profile === null) return 'onboarding';
  return profileFailed ? 'error' : 'loading';
}
