import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { LoadError } from '@/components/system/load-error';
import { Screen } from '@/components/system/screen';
import { ScreenHeader } from '@/components/system/screen-header';
import { Avatar, Button, EmptyState, ListItem, Skeleton } from '@/components/ui';
import { useAvatarUrl } from '@/hooks/use-avatar-url';
import { useBlockedUsers, useUnblockUser } from '@/hooks/use-safety';
import type { BlockedUser } from '@/api/safety';

function BlockedRow({ user, last }: { user: BlockedUser; last: boolean }) {
  const { t } = useTranslation();
  const avatarUrl = useAvatarUrl(user.avatar_url);
  const unblock = useUnblockUser();
  return (
    <ListItem
      title={user.full_name}
      leading={<Avatar name={user.full_name} uri={avatarUrl} size="sm" />}
      divider={!last}
      trailing={
        <Button
          size="sm"
          variant="outline"
          label={t('safety.unblock')}
          loading={unblock.isPending}
          onPress={() => unblock.mutate(user.user_id)}
        />
      }
    />
  );
}

/** Ayarlar > Engellenenler: engeli kaldırınca sohbet ve profil geri gelir. */
export default function BlockedScreen() {
  const { t } = useTranslation();
  const blocked = useBlockedUsers();

  return (
    <Screen
      scroll
      header={<ScreenHeader title={t('safety.blockedTitle')} onBack={() => router.back()} />}
    >
      {blocked.isPending ? (
        <View className="gap-3">
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
        </View>
      ) : blocked.isError ? (
        <LoadError onRetry={() => void blocked.refetch()} />
      ) : !blocked.data.length ? (
        <EmptyState
          title={t('safety.blockedEmpty.title')}
          description={t('safety.blockedEmpty.description')}
        />
      ) : (
        <View>
          {blocked.data.map((user, index) => (
            <BlockedRow key={user.user_id} user={user} last={index === blocked.data.length - 1} />
          ))}
        </View>
      )}
    </Screen>
  );
}
