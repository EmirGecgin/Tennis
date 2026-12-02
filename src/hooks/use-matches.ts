import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import * as React from 'react';

import {
  cancelMatch,
  getMatch,
  getMatchIdForRequest,
  getMyEloHistory,
  getPlayerStats,
  getRecentMatches,
  listMatches,
  reportNoShow,
  respondToResult,
  submitResult,
  type Match,
  type SubmitResultInput,
} from '@/api/matches';
import { subscribeToTable } from '@/api/realtime';

export const matchesKey = ['matches'] as const;

export function useMatches(enabled = true) {
  return useQuery({ queryKey: matchesKey, queryFn: listMatches, enabled, staleTime: 30 * 1000 });
}

/** Liste önbellekteyse detay beklemeden açılır. */
export function useMatch(id: string | undefined) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: ['match', id ?? ''],
    queryFn: () => getMatch(id as string),
    enabled: Boolean(id),
    placeholderData: () =>
      queryClient.getQueryData<Match[]>(matchesKey)?.find((match) => match.id === id),
  });
}

export function useMatchIdForRequest(requestId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: ['match-for-request', requestId ?? ''],
    queryFn: () => getMatchIdForRequest(requestId as string),
    enabled: Boolean(requestId) && enabled,
  });
}

/** Maç değişikliklerini anında yansıtır (Maçlar sekmesi ya da maç ekranı açıkken). */
export function useMatchesRealtime(enabled: boolean) {
  const queryClient = useQueryClient();
  React.useEffect(() => {
    if (!enabled) return;
    return subscribeToTable('matches', () => invalidateMatches(queryClient), {
      channel: 'matches',
    });
  }, [enabled, queryClient]);
}

/** Sonuç değişince maç listesi, detay, profil özeti ve Elo birlikte tazelenir. */
function invalidateMatches(queryClient: QueryClient) {
  void queryClient.invalidateQueries({ queryKey: matchesKey });
  void queryClient.invalidateQueries({ queryKey: ['match'] });
  void queryClient.invalidateQueries({ queryKey: ['player-stats'] });
  void queryClient.invalidateQueries({ queryKey: ['recent-matches'] });
  void queryClient.invalidateQueries({ queryKey: eloHistoryKey });
  // Elo ve güven puanı profilde.
  void queryClient.invalidateQueries({ queryKey: ['profile'] });
  void queryClient.invalidateQueries({ queryKey: ['player'] });
}

export function useSubmitResult() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: SubmitResultInput) => submitResult(input),
    onSettled: () => invalidateMatches(queryClient),
  });
}

type RespondInput = { matchId: string; action: 'confirm' | 'dispute'; reason?: string };

export function useRespondToResult() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ matchId, action, reason }: RespondInput) =>
      respondToResult(matchId, action, reason),
    onSettled: () => invalidateMatches(queryClient),
  });
}

export function useReportNoShow() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (matchId: string) => reportNoShow(matchId),
    onSettled: () => invalidateMatches(queryClient),
  });
}

export function useCancelMatch() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (matchId: string) => cancelMatch(matchId),
    onSettled: () => invalidateMatches(queryClient),
  });
}

export function usePlayerStats(userId: string | undefined) {
  return useQuery({
    queryKey: ['player-stats', userId ?? ''],
    queryFn: () => getPlayerStats(userId as string),
    enabled: Boolean(userId),
  });
}

export function useRecentMatches(userId: string | undefined, maxCount = 10) {
  return useQuery({
    queryKey: ['recent-matches', userId ?? '', maxCount],
    queryFn: () => getRecentMatches(userId as string, maxCount),
    enabled: Boolean(userId),
  });
}

export const eloHistoryKey = ['elo-history'] as const;

export function useMyEloHistory(enabled = true) {
  return useQuery({ queryKey: eloHistoryKey, queryFn: getMyEloHistory, enabled });
}
