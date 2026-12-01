import { signOut } from '@/api/auth';
import { getSupabase } from '@/lib/supabase';

/** Hesabı, profili ve fotoğrafları kalıcı olarak siler, sonra cihazdaki oturumu kapatır. */
export async function deleteAccount(): Promise<void> {
  const { error } = await getSupabase().functions.invoke('delete-account', { method: 'POST' });
  if (error) throw error;
  // Hesap silindi; oturum kapatma isteği hata verse de cihazdaki oturum temizlenir.
  await signOut().catch(() => {});
}
