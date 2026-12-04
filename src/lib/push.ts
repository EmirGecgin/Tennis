import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { APP_NAME } from '@/lib/constants';
import { palette } from '@/theme';

export type PushPermission = 'granted' | 'denied' | 'undetermined';

/** Şu an açık sohbet: o sohbetin mesaj bildirimi uygulama açıkken üstten düşmez. */
let openConversation: string | null = null;
export function setOpenConversation(conversationId: string | null) {
  openConversation = conversationId;
}

type PushData = { kind?: string; payload?: { conversation_id?: unknown } };

/** Uygulama açıkken gelen bildirim; açık sohbetin mesajıysa gösterilmez. */
export function shouldShowWhileOpen(data: PushData | undefined): boolean {
  if (!data || !openConversation) return true;
  const isOpenChat =
    (data.kind === 'message' || data.kind === 'coach_conversation') &&
    data.payload?.conversation_id === openConversation;
  return !isOpenChat;
}

let configured = false;
/** Açılışta bir kez: ön plan davranışı ve Android kanalı. */
export function configureNotifications() {
  if (configured) return;
  configured = true;
  Notifications.setNotificationHandler({
    handleNotification: async (notification) => {
      const show = shouldShowWhileOpen(notification.request.content.data as PushData);
      return {
        shouldShowBanner: show,
        shouldShowList: show,
        shouldPlaySound: show,
        shouldSetBadge: true,
      };
    },
  });
  if (Platform.OS === 'android') {
    void Notifications.setNotificationChannelAsync('default', {
      name: APP_NAME,
      // Paket bu enum'u ara dosyadan yeniden dışa aktarıyor; eslint çözemiyor.
      // eslint-disable-next-line import/namespace
      importance: Notifications.AndroidImportance.HIGH,
      lightColor: palette.light.court,
    }).catch(() => undefined);
  }
}

export async function getPushPermission(): Promise<PushPermission> {
  const { status } = await Notifications.getPermissionsAsync();
  return status;
}

export async function requestPushPermission(): Promise<PushPermission> {
  const { status } = await Notifications.requestPermissionsAsync();
  return status;
}

/**
 * Bu telefonun Expo push adresi. Simülatörde ve izin yokken `null`
 * (iOS simülatörü gerçek push adresi alamaz).
 */
export async function getPushToken(): Promise<string | null> {
  if (!Device.isDevice || Platform.OS === 'web') return null;
  const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined;
  if (!projectId) return null;
  try {
    const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
    return data;
  } catch {
    return null;
  }
}

export const pushPlatform = (): 'ios' | 'android' =>
  Platform.OS === 'android' ? 'android' : 'ios';
