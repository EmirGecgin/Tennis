import { z } from 'zod';

const optionalUrl = z.url().optional();
const optionalString = z.string().min(1).optional();

const schema = z.object({
  supabaseUrl: optionalUrl,
  supabasePublishableKey: optionalString,
  sentryDsn: optionalUrl,
});

export type Env = z.infer<typeof schema>;

/** Boş bırakılan değişkenler "ayarlanmamış" sayılır; hatalı biçim ise hemen hata verir. */
export function parseEnv(raw: Record<keyof Env, string | undefined>): Env {
  const cleaned = Object.fromEntries(
    Object.entries(raw).map(([key, value]) => [key, value?.trim() || undefined]),
  );
  return schema.parse(cleaned);
}

// Expo yalnızca `process.env.EXPO_PUBLIC_*` ifadesi birebir yazıldığında değeri pakete gömer.
export const env = parseEnv({
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
  supabasePublishableKey: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  sentryDsn: process.env.EXPO_PUBLIC_SENTRY_DSN,
});
