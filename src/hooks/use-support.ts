import { useMutation, useQuery } from '@tanstack/react-query';

import { getMySuspension, sendFeedback } from '@/api/support';

export const mySuspensionKey = (userId: string) => ['my-suspension', userId] as const;

export function useMySuspension(userId: string | undefined) {
  return useQuery({
    queryKey: mySuspensionKey(userId ?? 'anonymous'),
    queryFn: getMySuspension,
    enabled: Boolean(userId),
    staleTime: 0,
  });
}

export function useSendFeedback() {
  return useMutation({ mutationFn: sendFeedback });
}
