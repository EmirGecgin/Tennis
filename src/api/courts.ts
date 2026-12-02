import { getSupabase } from '@/lib/supabase';
import {
  normalizePhone,
  normalizeWebsite,
  type CourtSuggestionInput,
} from '@/lib/validation/court';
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

/** Kullanıcının bekleyen öneri sınırı dolduğunda (sunucu 5'te keser). */
export class PendingLimitError extends Error {
  constructor() {
    super('Too many pending court suggestions.');
    this.name = 'PendingLimitError';
  }
}

/** Öneri doğrulanmamış olarak eklenir; gönderen sunucuda oturumdan atanır. */
export async function suggestCourt(input: CourtSuggestionInput): Promise<CourtSummary> {
  const location = input.location as { latitude: number; longitude: number };
  const { data, error } = await getSupabase()
    .from('courts')
    .insert({
      name: input.name,
      city: input.city,
      district: input.district,
      lat: location.latitude,
      lng: location.longitude,
      surfaces: input.surfaces,
      has_indoor: input.hasIndoor,
      has_outdoor: input.hasOutdoor,
      phone: input.phone ? normalizePhone(input.phone) : null,
      website: input.website ? normalizeWebsite(input.website) : null,
      submission_note: input.note || null,
    })
    .select(SUMMARY_COLUMNS)
    .single();
  if (error) {
    if (error.code === 'P0001' && error.hint === 'pending_limit') throw new PendingLimitError();
    throw error;
  }
  return data;
}
