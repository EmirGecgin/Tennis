import { env } from '@/lib/env';

const TIMEOUT_MS = 8000;

/** Tablo gerektirmeden Supabase projesine ve anahtara erişilebildiğini doğrular. */
export async function checkSupabaseHealth(signal?: AbortSignal): Promise<true> {
  if (!env.supabaseUrl || !env.supabasePublishableKey) {
    throw new Error('Supabase is not configured.');
  }

  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = setTimeout(abort, TIMEOUT_MS);
  signal?.addEventListener('abort', abort);

  try {
    const response = await fetch(new URL('/auth/v1/health', env.supabaseUrl).toString(), {
      headers: { apikey: env.supabasePublishableKey },
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`Supabase health check failed: ${response.status}`);
    return true;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}
