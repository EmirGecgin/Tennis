import { env } from '@/lib/env';

/** Ekranlar da okuyabilsin diye istemciden ayrı: `.env` doldurulmuş mu? */
export const isSupabaseConfigured = Boolean(env.supabaseUrl && env.supabasePublishableKey);
