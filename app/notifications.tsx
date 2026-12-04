import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { FlatList, View } from 'react-native';

import { NotificationRow } from '@/components/notifications/notification-row';
import { Screen } from '@/components/system/screen';
import { ScreenHeader } from '@/components/system/screen-header';
import { Button, EmptyState, Skeleton } from '@/components/ui';
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from '@/hooks/use-notifications';
import { routeForNotification } from '@/lib/notification-routes';
import type { NotificationRow as Row } from '@/types/domain';

/** Bildirim merkezi: son 50 bildirim; dokununca okundu sayılır ve ilgili ekran açılır. */
export default function NotificationsScreen() {
  const { t } = useTranslation();
  const notifications = useNotifications();
  const markRead = useMarkNotificationRead();
  const markAll = useMarkAllNotificationsRead();
  const hasUnread = (notifications.data ?? []).some((row) => !row.read_at);

  const open = (row: Row) => {
    if (!row.read_at) markRead.mutate(row.id);
    const route = routeForNotification(row.kind, row.payload);
    if (route) router.push(route);
  };

  const body = (() => {
    if (notifications.isPending) {
      return (
        <View className="gap-3" testID="notifications-loading">
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
        </View>
      );
    }
    if (notifications.isError) {
      return (
        <EmptyState
          title={t('notifications.error.title')}
          description={t('notifications.error.description')}
          action={{ label: t('common.retry'), onPress: () => void notifications.refetch() }}
        />
      );
    }
    if (notifications.data.length === 0) {
      return (
        <EmptyState
          title={t('notifications.empty.title')}
          description={t('notifications.empty.description')}
        />
      );
    }
    return (
      <FlatList
        className="-mx-5"
        contentContainerClassName="px-5 pb-6"
        data={notifications.data}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => <NotificationRow row={item} onPress={() => open(item)} />}
        refreshing={notifications.isRefetching}
        onRefresh={() => void notifications.refetch()}
      />
    );
  })();

  return (
    <Screen
      className="gap-2"
      style={{ paddingBottom: 0 }}
      header={
        <ScreenHeader
          title={t('notifications.title')}
          onBack={() => router.back()}
          action={
            hasUnread ? (
              <Button
                size="sm"
                variant="ghost"
                label={t('notifications.markAllRead')}
                onPress={() => markAll.mutate()}
              />
            ) : null
          }
        />
      }
    >
      {body}
    </Screen>
  );
}
