import { useQuery, useQueryClient } from '@tanstack/react-query';

import { getPlayer, listPlayers } from '@/api/players';
import type { ProfileRow } from '@/types/domain';

export const playersKey = (city: string) => ['players', city] as const;

/** Keşfet listesi: 2 dakika taze sayılır, ekrana dönünce arkada tazelenir. */
export function usePlayers(city: string | undefined, userId: string | undefined) {
  return useQuery({
    queryKey: playersKey(city ?? ''),
    queryFn: () => listPlayers(city as string, userId as string),
    enabled: Boolean(city && userId),
    staleTime: 2 * 60 * 1000,
  });
}

/** Liste önbellekteyse profil beklemeden açılır. */
export function usePlayer(id: string | undefined) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: ['player', id ?? ''],
    queryFn: () => getPlayer(id as string),
    enabled: Boolean(id),
    staleTime: 2 * 60 * 1000,
    placeholderData: () =>
      queryClient
        .getQueriesData<ProfileRow[]>({ queryKey: ['players'] })
        .flatMap(([, players]) => players ?? [])
        .find((player) => player.id === id),
  });
}
