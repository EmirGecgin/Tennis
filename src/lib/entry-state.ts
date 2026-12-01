export type EntryState = 'loading' | 'signedOut' | 'error' | 'onboarding' | 'member';

type EntryInput = {
  sessionReady: boolean;
  signedIn: boolean;
  /** `undefined`: henüz bilinmiyor; `null`: profil yok. */
  profile: object | null | undefined;
  profileFailed: boolean;
};

/** Uygulamanın giriş durumu. Eldeki profil, sonradan gelen yenileme hatasından önceliklidir. */
export function entryState({
  sessionReady,
  signedIn,
  profile,
  profileFailed,
}: EntryInput): EntryState {
  if (!sessionReady) return 'loading';
  if (!signedIn) return 'signedOut';
  if (profile) return 'member';
  if (profile === null) return 'onboarding';
  return profileFailed ? 'error' : 'loading';
}
