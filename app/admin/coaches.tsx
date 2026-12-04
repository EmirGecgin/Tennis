import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AdminQuery } from '@/components/admin/admin-query';
import { Screen } from '@/components/system/screen';
import { ScreenHeader } from '@/components/system/screen-header';
import { Avatar, ListItem } from '@/components/ui';
import type { AdminCoach } from '@/api/admin';
import { useAvatarUrl } from '@/hooks/use-avatar-url';
import { usePendingCoaches } from '@/hooks/use-admin';
import { notificationTime } from '@/lib/notification-text';

function CoachRow({ coach, last }: { coach: AdminCoach; last: boolean }) {
  const { t } = useTranslation();
  const avatarUrl = useAvatarUrl(coach.avatar_url);
  return (
    <ListItem
      title={coach.full_name}
      subtitle={`${coach.headline} · ${
        coach.verification_requested_at
          ? t('admin.coaches.requested', {
              when: notificationTime(coach.verification_requested_at, t),
            })
          : ''
      }`}
      leading={<Avatar name={coach.full_name} uri={avatarUrl} size="sm" />}
      divider={!last}
      onPress={() => router.push({ pathname: '/admin/coach/[id]', params: { id: coach.user_id } })}
    />
  );
}

/** Doğrulama bekleyen hocalar, en eski talep üstte. */
export default function AdminCoachesScreen() {
  const { t } = useTranslation();
  const coaches = usePendingCoaches();
  return (
    <Screen
      scroll
      header={<ScreenHeader title={t('admin.sections.coaches')} onBack={() => router.back()} />}
    >
      <AdminQuery query={coaches} empty={t('admin.coaches.empty', { returnObjects: true })}>
        {(rows) => (
          <View>
            {rows.map((coach, index) => (
              <CoachRow key={coach.user_id} coach={coach} last={index === rows.length - 1} />
            ))}
          </View>
        )}
      </AdminQuery>
    </Screen>
  );
}
