import { getSupabase } from '@/lib/supabase';

export type AppConfig = {
  minSupportedVersion: string | null;
  storeUrlIos: string | null;
  storeUrlAndroid: string | null;
};

const text = (value: unknown) => (typeof value === 'string' && value.trim() ? value : null);

/** Giriş öncesi de okunur (anon); panelden değişir. */
export async function getAppConfig(): Promise<AppConfig> {
  const { data, error } = await getSupabase()
    .from('app_config')
    .select('key, value')
    .in('key', ['min_supported_version', 'store_url_ios', 'store_url_android']);
  if (error) throw error;
  const values = new Map((data ?? []).map((row) => [row.key, row.value as unknown]));
  return {
    minSupportedVersion: text(values.get('min_supported_version')),
    storeUrlIos: text(values.get('store_url_ios')),
    storeUrlAndroid: text(values.get('store_url_android')),
  };
}
