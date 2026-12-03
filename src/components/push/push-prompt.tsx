import AsyncStorage from '@react-native-async-storage/async-storage';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button, Sheet, Text, type SheetRef } from '@/components/ui';
import { syncPushToken } from '@/hooks/use-push';
import { getPushPermission, requestPushPermission } from '@/lib/push';

/** "Şimdi değil" denince bu kadar gün yeniden sorulmaz. */
export const PROMPT_COOLDOWN_DAYS = 14;
const DISMISSED_KEY = 'push-prompt-dismissed-at';

export type PushPromptReason = 'request' | 'message';

/** Sistem penceresinden önce kendi açıklamamızı göstermeli miyiz? */
export function shouldAskForPush(
  permission: string,
  dismissedAt: string | null,
  now = Date.now(),
): boolean {
  // iOS sistem penceresini yalnızca bir kez gösterir; reddedildiyse ısrar edilmez
  // (Ayarlar > Bildirimler ekranı telefon ayarlarına yönlendirir).
  if (permission !== 'undetermined') return false;
  if (!dismissedAt) return true;
  const last = Date.parse(dismissedAt);
  return Number.isNaN(last) || now - last > PROMPT_COOLDOWN_DAYS * 86400000;
}

const PushPromptContext = React.createContext<(reason: PushPromptReason) => void>(() => {});

/**
 * Bildirim izni ilk açılışta değil, kullanıcı bir teklif gönderince ya da mesaj yazınca
 * sorulur (karar: faz-6 "İzin isteme anı"). Önce bizim kartımız, "Haber ver" denirse sistem.
 */
export function PushPromptProvider({ children }: { children: React.ReactNode }) {
  const { t } = useTranslation();
  const sheet = React.useRef<SheetRef>(null);
  const [reason, setReason] = React.useState<PushPromptReason>('request');
  const asking = React.useRef(false);

  const ask = React.useCallback(async (next: PushPromptReason) => {
    if (asking.current) return;
    const [permission, dismissedAt] = await Promise.all([
      getPushPermission().catch(() => 'denied'),
      AsyncStorage.getItem(DISMISSED_KEY).catch(() => null),
    ]);
    if (!shouldAskForPush(permission, dismissedAt)) return;
    asking.current = true;
    setReason(next);
    sheet.current?.present();
  }, []);

  const allow = async () => {
    sheet.current?.dismiss();
    if ((await requestPushPermission().catch(() => 'denied')) === 'granted') {
      await syncPushToken();
    }
  };

  const later = () => {
    void AsyncStorage.setItem(DISMISSED_KEY, new Date().toISOString()).catch(() => undefined);
    sheet.current?.dismiss();
  };

  const value = React.useCallback((next: PushPromptReason) => void ask(next), [ask]);

  return (
    <PushPromptContext.Provider value={value}>
      {children}
      <Sheet
        ref={sheet}
        title={t(`push.prompt.${reason}.title`)}
        onDismiss={() => {
          asking.current = false;
        }}
      >
        <Text className="text-text-muted">{t(`push.prompt.${reason}.description`)}</Text>
        <View className="gap-2">
          <Button label={t('push.prompt.allow')} onPress={() => void allow()} />
          <Button variant="ghost" label={t('push.prompt.later')} onPress={later} />
        </View>
      </Sheet>
    </PushPromptContext.Provider>
  );
}

/** Teklif gönderildikten ya da mesaj yazıldıktan sonra çağrılır; gerekmiyorsa hiçbir şey yapmaz. */
export function useAskForPush() {
  return React.useContext(PushPromptContext);
}
