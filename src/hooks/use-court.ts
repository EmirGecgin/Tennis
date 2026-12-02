import { useQuery, useQueryClient } from '@tanstack/react-query';

import { getCourt } from '@/api/courts';
import type { CourtSummary } from '@/types/domain';

/** Kort listesi önbellekteyse detay beklemeden açılır, arkada tazelenir. */
export function useCourt(id: string | undefined) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: ['court', id ?? ''],
    queryFn: () => getCourt(id as string),
    enabled: Boolean(id),
    staleTime: 10 * 60 * 1000,
    placeholderData: () =>
      queryClient
        .getQueriesData<CourtSummary[]>({ queryKey: ['courts'] })
        .flatMap(([, courts]) => courts ?? [])
        .find((court) => court.id === id),
  });
}
