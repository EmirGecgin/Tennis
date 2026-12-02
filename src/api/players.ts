import { PROFILE_COLUMNS } from '@/api/profile';
import { getSupabase } from '@/lib/supabase';
import type { ProfileRow } from '@/types/domain';

/** Bir şehirde listelenen en fazla oyuncu; sıralama ve filtre telefonda yapılır. */
const PLAYER_LIMIT = 300;

/**
 * Şehrin oyuncuları (kendin hariç). Engellediğin ya da seni engelleyen kişiler RLS ile
 * zaten gelmez. En son aktif olanlar önce gelir ki sınıra takılan eski hesaplar olsun.
 */
export async function listPlayers(city: string, exceptUserId: string): Promise<ProfileRow[]> {
  const { data, error } = await getSupabase()
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .eq('city', city)
    .neq('id', exceptUserId)
    .order('last_active_at', { ascending: false, nullsFirst: false })
    .limit(PLAYER_LIMIT);
  if (error) throw error;
  return data;
}

/** Tek oyuncu; yoksa ya da engel varsa `null`. */
export async function getPlayer(id: string): Promise<ProfileRow | null> {
  const { data, error } = await getSupabase()
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  return data;
}

/** Birden çok oyuncu (ör. maç geçmişindeki rakipler). Engelli ya da silinmiş olanlar gelmez. */
export async function getPlayersByIds(ids: readonly string[]): Promise<ProfileRow[]> {
  if (ids.length === 0) return [];
  const { data, error } = await getSupabase()
    .from('profiles')
    .select(PROFILE_COLUMNS)
    .in('id', [...ids]);
  if (error) throw error;
  return data;
}
