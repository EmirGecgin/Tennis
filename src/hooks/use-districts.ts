import { useQuery } from '@tanstack/react-query';

import { getDistricts } from '@/api/districts';

/** Liste nadiren değişir: uygulama açık olduğu sürece bir kez çekilir. */
export function useDistricts() {
  return useQuery({
    queryKey: ['districts'],
    queryFn: getDistricts,
    staleTime: Infinity,
    gcTime: Infinity,
  });
}
