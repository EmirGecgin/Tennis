import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as React from 'react';

import { subscribeToTable } from '@/api/realtime';
import {
  createRequest,
  getRequest,
  listRequests,
  respondToRequest,
  type MatchRequest,
} from '@/api/requests';
import type { RequestInput } from '@/lib/validation/request';

export const requestsKey = ['requests'] as const;

export function useRequests(enabled = true) {
  return useQuery({ queryKey: requestsKey, queryFn: listRequests, enabled, staleTime: 30 * 1000 });
}

/** Liste önbellekteyse detay beklemeden açılır. */
export function useRequest(id: string | undefined) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: ['request', id ?? ''],
    queryFn: () => getRequest(id as string),
    enabled: Boolean(id),
    placeholderData: () =>
      queryClient.getQueryData<MatchRequest[]>(requestsKey)?.find((request) => request.id === id),
  });
}

/** Teklif değişikliklerini anında yansıtır (Maçlar sekmesi açıkken). */
export function useRequestsRealtime(enabled: boolean) {
  const queryClient = useQueryClient();
  React.useEffect(() => {
    if (!enabled) return;
    return subscribeToTable(
      'match_requests',
      () => {
        void queryClient.invalidateQueries({ queryKey: requestsKey });
        void queryClient.invalidateQueries({ queryKey: ['request'] });
      },
      { channel: 'match-requests' },
    );
  }, [enabled, queryClient]);
}

export function useCreateRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: RequestInput) => createRequest(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: requestsKey }),
  });
}

type RespondInput = {
  id: string;
  action: 'accept' | 'decline' | 'cancel';
  chosenTime?: string;
};

export function useRespondToRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, action, chosenTime }: RespondInput) =>
      respondToRequest(id, action, chosenTime),
    // Hata da olsa liste tazelenir: teklif bu arada başkası tarafından alınmış olabilir.
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: requestsKey });
      void queryClient.invalidateQueries({ queryKey: ['request'] });
      void queryClient.invalidateQueries({ queryKey: ['conversations'] });
    },
  });
}
