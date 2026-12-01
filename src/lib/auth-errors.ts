export type AuthErrorKey =
  'rateLimited' | 'invalidCode' | 'emailNotAllowed' | 'invalidEmail' | 'network' | 'generic';

type ErrorLike = { code?: string; status?: number; name?: string };

/** Supabase Auth hatasını kullanıcıya gösterilecek metin anahtarına çevirir (`auth.errors.*`). */
export function authErrorKey(error: unknown): AuthErrorKey {
  const { code, status, name } = (error ?? {}) as ErrorLike;
  if (code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit') {
    return 'rateLimited';
  }
  if (code === 'otp_expired') return 'invalidCode';
  if (code === 'email_address_not_authorized') return 'emailNotAllowed';
  if (code === 'email_address_invalid' || code === 'validation_failed') return 'invalidEmail';
  if (status === 429) return 'rateLimited';
  if (name === 'AuthRetryableFetchError' || status === 0) return 'network';
  return 'generic';
}
