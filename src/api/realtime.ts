import { getSupabase } from '@/lib/supabase';

type Table = 'match_requests' | 'matches' | 'messages' | 'conversation_members' | 'notifications';

/**
 * Tablodaki değişiklikleri dinler; RLS'ye tabidir (yalnızca görebildiğin satırlar gelir).
 * `filter` PostgREST biçiminde, ör. `conversation_id=eq.<id>`. Dönen fonksiyon aboneliği kapatır.
 */
export function subscribeToTable(
  table: Table,
  onChange: () => void,
  options: { channel: string; filter?: string; event?: 'INSERT' | 'UPDATE' | '*' } = {
    channel: table,
  },
): () => void {
  const supabase = getSupabase();
  // Ad her abonelikte benzersiz: aynı adlı kanal kapanırken yeniden açılırsa (ör. efekt iki
  // kez çalışınca) yeni abonelik kapanan kanala bağlanıp olayları kaçırıyordu.
  const channel = supabase
    .channel(`${options.channel}:${Date.now().toString(36)}:${Math.random().toString(36).slice(2)}`)
    .on(
      'postgres_changes',
      { event: options.event ?? '*', schema: 'public', table, filter: options.filter },
      () => onChange(),
    )
    .subscribe();
  return () => {
    void supabase.removeChannel(channel);
  };
}
