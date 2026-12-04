import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as React from 'react';

import {
  countUnreadNotifications,
  getNotificationPrefs,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  setNotificationPrefs,
  type NotificationPrefs,
} from '@/api/notifications';
import { subscribeToTable } from '@/api/realtime';
import type { NotificationRow } from '@/types/domain';

/** Push gelince `use-push` de bu anahtarı tazeler. */
export const notificationsKey = ['notifications'] as const;
const listKey = [...notificationsKey, 'list'] as const;
const unreadKey = [...notificationsKey, 'unread'] as const;
const prefsKey = (userId: string) => ['notification-prefs', userId] as const;

export function useNotifications() {
  return useQuery({ queryKey: listKey, queryFn: listNotifications, staleTime: 30 * 1000 });
}

export function useUnreadNotificationCount(enabled = true) {
  return useQuery({
    queryKey: unreadKey,
    queryFn: countUnreadNotifications,
    enabled,
    staleTime: 30 * 1000,
  });
}

/** Yeni bildirim ya da okundu işareti (başka telefondan da) zil sayısını hemen günceller. */
export function useNotificationsRealtime(userId: string | null) {
  const queryClient = useQueryClient();
  React.useEffect(() => {
    if (!userId) return;
    return subscribeToTable(
      'notifications',
      () => void queryClient.invalidateQueries({ queryKey: notificationsKey }),
      { channel: 'notifications', filter: `user_id=eq.${userId}` },
    );
  }, [userId, queryClient]);
}

/** Okundu işareti listede hemen görünür; sayı sunucudan tazelenir. */
function markLocally(queryClient: ReturnType<typeof useQueryClient>, id?: string) {
  const now = new Date().toISOString();
  queryClient.setQueryData<NotificationRow[]>(listKey, (rows) =>
    rows?.map((row) => (row.read_at || (id && row.id !== id) ? row : { ...row, read_at: now })),
  );
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: markNotificationRead,
    onMutate: (id) => markLocally(queryClient, id),
    onSettled: () => queryClient.invalidateQueries({ queryKey: notificationsKey }),
  });
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: markAllNotificationsRead,
    onMutate: () => markLocally(queryClient),
    onSettled: () => queryClient.invalidateQueries({ queryKey: notificationsKey }),
  });
}

export function useNotificationPrefs(userId: string | undefined) {
  return useQuery({
    queryKey: prefsKey(userId ?? ''),
    queryFn: () => getNotificationPrefs(userId as string),
    enabled: Boolean(userId),
  });
}

/** Anahtar hemen döner; kayıt başarısız olursa eski değere geri alınır. */
export function useSetNotificationPrefs(userId: string | undefined) {
  const queryClient = useQueryClient();
  const key = prefsKey(userId ?? '');
  return useMutation({
    mutationFn: setNotificationPrefs,
    onMutate: async (prefs: NotificationPrefs) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<NotificationPrefs>(key);
      queryClient.setQueryData(key, prefs);
      return { previous };
    },
    onError: (_error, _prefs, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  });
}
