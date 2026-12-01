import { useQuery } from '@tanstack/react-query';

import { checkSupabaseHealth } from '@/api/health';
import { isSupabaseConfigured } from '@/lib/supabase-config';

export type ConnectionState = 'missing' | 'checking' | 'ok' | 'error';

export function useSupabaseHealth() {
  const query = useQuery({
    queryKey: ['supabase', 'health'],
    queryFn: ({ signal }) => checkSupabaseHealth(signal),
    enabled: isSupabaseConfigured,
    retry: 1,
  });

  let state: ConnectionState = 'checking';
  if (!isSupabaseConfigured) state = 'missing';
  else if (query.isFetching) state = 'checking';
  else if (query.isSuccess) state = 'ok';
  else if (query.isError) state = 'error';

  return { state, retry: () => query.refetch() };
}
