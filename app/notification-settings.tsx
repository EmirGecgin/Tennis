import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Linking, View } from 'react-native';

import { Screen } from '@/components/system/screen';
import { ScreenHeader } from '@/components/system/screen-header';
import { Button, Card, EmptyState, Skeleton, SwitchRow, Text } from '@/components/ui';
import type { NotificationPrefs } from '@/api/notifications';
import { useNotificationPrefs, useSetNotificationPrefs } from '@/hooks/use-notifications';
import { usePushPermission } from '@/hooks/use-push';
import { useUser } from '@/hooks/use-session';

const CATEGORIES = ['requests', 'messages', 'matches', 'coach'] as const;

/** Ayarlar > Bildirimler: kategori başına telefona bildirim aç/kapa. */
export default function NotificationSettingsScreen() {
  const { t } = useTranslation();
  const user = useUser();
  const prefs = useNotificationPrefs(user?.id);
  const save = useSetNotificationPrefs(user?.id);
  const push = usePushPermission();

  const toggle = (key: keyof NotificationPrefs, value: boolean) => {
    if (!prefs.data) return;
    save.mutate({ ...prefs.data, [key]: value });
  };

  const permissionCard =
    push.permission === 'denied' || push.permission === 'undetermined' ? (
      <Card className="gap-3">
        <View className="gap-1">
          <Text variant="bodyStrong">
            {t(`notifications.prefs.permission.${PERMISSION_KEY[push.permission]}.title`)}
          </Text>
          <Text variant="caption">
            {t(`notifications.prefs.permission.${PERMISSION_KEY[push.permission]}.description`)}
          </Text>
        </View>
        <Button
          variant="secondary"
          label={t(`notifications.prefs.permission.${PERMISSION_KEY[push.permission]}.action`)}
          onPress={() =>
            push.permission === 'denied' ? void Linking.openSettings() : void push.request()
          }
        />
      </Card>
    ) : null;

  return (
    <Screen
      scroll
      header={<ScreenHeader title={t('notifications.prefs.title')} onBack={() => router.back()} />}
    >
      <Text className="text-text-muted">{t('notifications.prefs.intro')}</Text>
      {permissionCard}
      {prefs.isPending ? (
        <View className="gap-3">
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
        </View>
      ) : prefs.isError ? (
        <EmptyState
          title={t('notifications.prefs.loadError')}
          action={{ label: t('common.retry'), onPress: () => void prefs.refetch() }}
        />
      ) : (
        <View>
          {CATEGORIES.map((key, index) => (
            <SwitchRow
              key={key}
              title={t(`notifications.prefs.${key}.title`)}
              description={t(`notifications.prefs.${key}.description`)}
              value={prefs.data[key]}
              onValueChange={(value) => toggle(key, value)}
              divider={index < CATEGORIES.length - 1}
            />
          ))}
        </View>
      )}
      {save.isError ? (
        <Text variant="caption" accessibilityLiveRegion="polite" className="text-danger">
          {t('notifications.prefs.saveError')}
        </Text>
      ) : null}
    </Screen>
  );
}

const PERMISSION_KEY = { denied: 'off', undetermined: 'ask' } as const;
