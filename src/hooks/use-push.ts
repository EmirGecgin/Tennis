import { useQueryClient } from '@tanstack/react-query';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import * as React from 'react';
import { AppState } from 'react-native';

import { markNotificationRead } from '@/api/notifications';
import { registerPushToken } from '@/api/push';
import { routeForNotification } from '@/lib/notification-routes';
import {
  configureNotifications,
  getPushPermission,
  getPushToken,
  pushPlatform,
  requestPushPermission,
  type PushPermission,
} from '@/lib/push';
import type { NotificationKind } from '@/types/domain';

/** İzin verilmişse bu telefonun adresini kaydeder (adres zamanla değişebilir). */
export async function syncPushToken(): Promise<boolean> {
  if ((await getPushPermission()) !== 'granted') return false;
  const token = await getPushToken();
  if (!token) return false;
  await registerPushToken(token, pushPlatform()).catch(() => undefined);
  return true;
}

type PushData = {
  notificationId?: string;
  kind?: NotificationKind;
  payload?: Record<string, unknown>;
};

/**
 * Oturum açıkken: adresi kaydet, bildirime dokununca ilgili ekranı aç ve okundu işaretle,
 * gelen bildirimde bildirim listesini tazele. Kök düzende bir kez kullanılır.
 */
export function usePushNotifications(userId: string | null) {
  const queryClient = useQueryClient();
  const handled = React.useRef(new Set<string>());

  React.useEffect(() => {
    configureNotifications();
  }, []);

  React.useEffect(() => {
    if (!userId) return;
    void syncPushToken();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') void syncPushToken();
    });
    return () => subscription.remove();
  }, [userId]);

  React.useEffect(() => {
    if (!userId) return;

    const open = (response: Notifications.NotificationResponse | null) => {
      if (!response) return;
      const data = response.notification.request.content.data as PushData | undefined;
      const key = data?.notificationId ?? response.notification.request.identifier;
      if (handled.current.has(key)) return;
      handled.current.add(key);
      if (data?.notificationId) {
        void markNotificationRead(data.notificationId)
          .then(() => queryClient.invalidateQueries({ queryKey: ['notifications'] }))
          .catch(() => undefined);
      }
      const route = data?.kind ? routeForNotification(data.kind, data.payload ?? {}) : null;
      if (route) router.push(route);
    };

    // Uygulama bildirime dokunularak açıldıysa.
    void Notifications.getLastNotificationResponseAsync().then(open);
    const tapped = Notifications.addNotificationResponseReceivedListener(open);
    const arrived = Notifications.addNotificationReceivedListener(() => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    });
    return () => {
      tapped.remove();
      arrived.remove();
    };
  }, [userId, queryClient]);
}

/** Telefonun bildirim izni; uygulamaya dönünce (ör. telefon ayarlarından) yeniden okunur. */
export function usePushPermission() {
  const [permission, setPermission] = React.useState<PushPermission | null>(null);
  const refresh = React.useCallback(() => {
    void getPushPermission()
      .then(setPermission)
      .catch(() => setPermission('undetermined'));
  }, []);
  React.useEffect(() => {
    refresh();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => subscription.remove();
  }, [refresh]);

  const request = React.useCallback(async () => {
    const result = await requestPushPermission().catch(() => 'denied' as const);
    setPermission(result);
    if (result === 'granted') await syncPushToken();
  }, []);

  return { permission, request };
}
