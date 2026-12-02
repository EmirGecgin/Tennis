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

/** Tek kort; yoksa ya da kullanıcı göremiyorsa (başkasının önerisi) `null`. */
export async function getCourt(id: string): Promise<CourtSummary | null> {
  const { data, error } = await getSupabase()
    .from('courts')
    .select(SUMMARY_COLUMNS)
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export function getCourtPhotoUrl(path: string): string {
  return getSupabase().storage.from('court-photos').getPublicUrl(path).data.publicUrl;
}
