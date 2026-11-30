import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import { env } from '@/lib/env';
import type { Database } from '@/types/database';

let client: SupabaseClient<Database> | undefined;

export const isSupabaseConfigured = Boolean(env.supabaseUrl && env.supabasePublishableKey);

/** Yalnızca `src/api/` içinden kullanılır; ekranlar Supabase'i doğrudan çağırmaz. */
export function getSupabase(): SupabaseClient<Database> {
  if (!env.supabaseUrl || !env.supabasePublishableKey) {
    throw new Error('Supabase is not configured. See .env.example.');
  }
  client ??= createClient<Database>(env.supabaseUrl, env.supabasePublishableKey, {
    auth: {
      storage: AsyncStorage,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  });
  return client;
}
