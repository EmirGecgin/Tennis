import { getSupabase } from '@/lib/supabase';
import type { CourtSummary } from '@/types/domain';

/** Listede ve haritada gereken kolonlar. Öneri notu bilerek çekilmez. */
const SUMMARY_COLUMNS =
  'id, name, address, city, district, lat, lng, surfaces, has_indoor, has_outdoor, court_count, phone, website, photos, is_verified';

/**
 * Şehrin kortları: doğrulanmışlar ve kullanıcının kendi bekleyen önerileri (RLS ayırır).
 * Şehir başına kort sayısı az olduğu için sayfalama yok; filtreler telefonda uygulanır.
 */
export async function listCourts(city: string): Promise<CourtSummary[]> {
  const { data, error } = await getSupabase()
    .from('courts')
    .select(SUMMARY_COLUMNS)
    .eq('city', city)
    .order('name');
  if (error) throw error;
  return data;
}
