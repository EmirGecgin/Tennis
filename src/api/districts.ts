import type { District } from '@/lib/locations';
import { getSupabase } from '@/lib/supabase';

/** Desteklenen tüm şehir ve ilçeler (oturum gerektirir). */
export async function getDistricts(): Promise<District[]> {
  const { data, error } = await getSupabase().from('districts').select('city, name');
  if (error) throw error;
  // Boş liste bir kurulum hatasıdır; seçici sessizce boş görünmesin.
  if (data.length === 0) throw new Error('District list is empty.');
  return data;
}
