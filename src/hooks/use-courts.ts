import { useQuery } from '@tanstack/react-query';

import { listCourts } from '@/api/courts';

export const courtsKey = (city: string) => ['courts', city] as const;

/** Kort listesi seyrek değişir: 10 dakika taze sayılır. */
export function useCourts(city: string | undefined) {
  return useQuery({
    queryKey: courtsKey(city ?? ''),
    queryFn: () => listCourts(city as string),
    enabled: Boolean(city),
    staleTime: 10 * 60 * 1000,
  });
}
