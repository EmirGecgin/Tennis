import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  getAdminCounts,
  listAdminReports,
  listDisputedMatches,
  listFeedback,
  listPendingCoaches,
  listPendingCourts,
  resolveDispute,
  resolveReport,
  reviewCoach,
  reviewCourt,
  searchUsers,
  setCoachHidden,
  suspendUser,
  unsuspendUser,
  type ReportStatus,
} from '@/api/admin';

const adminKey = ['admin'] as const;

/** Admin her an güncel veriyi görsün: listeler her açılışta sunucudan tazelenir. */
const fresh = { staleTime: 0 } as const;

export function useAdminCounts() {
  return useQuery({ queryKey: [...adminKey, 'counts'], queryFn: getAdminCounts, ...fresh });
}

export function useAdminReports(status: ReportStatus) {
  return useQuery({
    queryKey: [...adminKey, 'reports', status],
    queryFn: () => listAdminReports(status),
    ...fresh,
  });
}

export function usePendingCoaches() {
  return useQuery({ queryKey: [...adminKey, 'coaches'], queryFn: listPendingCoaches, ...fresh });
}

export function usePendingCourts() {
  return useQuery({ queryKey: [...adminKey, 'courts'], queryFn: listPendingCourts, ...fresh });
}

export function useDisputedMatches() {
  return useQuery({ queryKey: [...adminKey, 'disputes'], queryFn: listDisputedMatches, ...fresh });
}

export function useAdminUsers(query: string) {
  const trimmed = query.trim();
  return useQuery({
    queryKey: [...adminKey, 'users', trimmed],
    queryFn: () => searchUsers(trimmed),
    enabled: trimmed.length >= 2,
    ...fresh,
  });
}

export function useAdminFeedback() {
  return useQuery({ queryKey: [...adminKey, 'feedback'], queryFn: listFeedback, ...fresh });
}

/**
 * Her işlemden sonra admin listeleri ve işlemin dokunduğu kullanıcı verileri tazelenir.
 * Başarısız işlemde de tazelenir: kayıt başka bir admin tarafından kapatılmış olabilir.
 */
function useAdminMutation<Input>(
  mutationFn: (input: Input) => Promise<void>,
  affected: readonly (readonly string[])[] = [],
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: adminKey });
      for (const queryKey of affected) void queryClient.invalidateQueries({ queryKey });
    },
  });
}

export const useResolveReport = () =>
  useAdminMutation(resolveReport, [['coaches'], ['coach'], ['reviews'], ['conversations']]);
export const useSetCoachHidden = () => useAdminMutation(setCoachHidden, [['coaches'], ['coach']]);
export const useReviewCoach = () => useAdminMutation(reviewCoach, [['coaches'], ['coach']]);
export const useReviewCourt = () => useAdminMutation(reviewCourt, [['courts'], ['court']]);
export const useResolveDispute = () => useAdminMutation(resolveDispute, [['matches'], ['match']]);
export const useSuspendUser = () => useAdminMutation(suspendUser, [['players'], ['player']]);
export const useUnsuspendUser = () => useAdminMutation(unsuspendUser, [['players'], ['player']]);
