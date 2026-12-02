import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { blockUser, listBlockedUsers, report, unblockUser } from '@/api/safety';

const blockedKey = ['blocked'] as const;

/** Engel her yerde görünürlüğü değiştirir: Keşfet, teklifler, sohbetler, profiller. */
const AFFECTED = [
  ['players'],
  ['player'],
  ['requests'],
  ['request'],
  ['conversations'],
  blockedKey,
];

/**
 * Tazeleme beklenmez: engelden sonra açık profil "bulunamadı"ya dönüp menüyü kaldırabilir;
 * ekran önce geri dönsün, listeler arkada tazelensin.
 */
function useInvalidateAffected() {
  const queryClient = useQueryClient();
  return () => {
    for (const queryKey of AFFECTED) void queryClient.invalidateQueries({ queryKey });
  };
}

export function useBlockedUsers() {
  return useQuery({ queryKey: blockedKey, queryFn: listBlockedUsers });
}

export function useBlockUser() {
  const invalidate = useInvalidateAffected();
  return useMutation({ mutationFn: blockUser, onSuccess: invalidate });
}

export function useUnblockUser() {
  const invalidate = useInvalidateAffected();
  return useMutation({ mutationFn: unblockUser, onSuccess: invalidate });
}

export function useReport() {
  return useMutation({ mutationFn: report });
}
