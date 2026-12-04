import { useQuery } from '@tanstack/react-query';

import { getMyInvite } from '@/api/invite';

export function useMyInvite(userId: string | undefined) {
  return useQuery({
    queryKey: ['my-invite', userId ?? 'anonymous'],
    queryFn: getMyInvite,
    enabled: Boolean(userId),
  });
}
