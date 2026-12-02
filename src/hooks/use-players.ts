import { useQuery, useQueryClient } from '@tanstack/react-query';

import { getPlayer, getPlayersByIds, listPlayers } from '@/api/players';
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

/** Birden çok oyuncu, kimliğe göre sözlük olarak (maç geçmişindeki rakip adları için). */
export function usePlayersByIds(ids: readonly string[]) {
  const sorted = [...new Set(ids)].sort();
  return useQuery({
    queryKey: ['players-by-id', ...sorted],
    queryFn: () => getPlayersByIds(sorted),
    enabled: sorted.length > 0,
    staleTime: 5 * 60 * 1000,
    select: (players) => new Map(players.map((player) => [player.id, player])),
  });
}
