import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AdminQuery } from '@/components/admin/admin-query';
import { Screen } from '@/components/system/screen';
import { ScreenHeader } from '@/components/system/screen-header';
import { ListItem } from '@/components/ui';
import { usePendingCourts } from '@/hooks/use-admin';
import { notificationTime } from '@/lib/notification-text';

/** Oyuncuların kort önerileri, en eski üstte. */
export default function AdminCourtsScreen() {
  const { t } = useTranslation();
  const courts = usePendingCourts();
  return (
    <Screen
      scroll
      header={<ScreenHeader title={t('admin.sections.courts')} onBack={() => router.back()} />}
    >
      <AdminQuery query={courts} empty={t('admin.courts.empty', { returnObjects: true })}>
        {(rows) => (
          <View>
            {rows.map((court, index) => (
              <ListItem
                key={court.court_id}
                title={court.name}
                subtitle={`${court.district} · ${t('admin.courts.submittedBy', {
                  name: court.submitter_name ?? t('admin.unknownUser'),
                })} · ${notificationTime(court.created_at, t)}`}
                divider={index < rows.length - 1}
                onPress={() =>
                  router.push({ pathname: '/admin/court/[id]', params: { id: court.court_id } })
                }
              />
            ))}
          </View>
        )}
      </AdminQuery>
    </Screen>
  );
}
