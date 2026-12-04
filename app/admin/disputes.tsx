import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AdminQuery } from '@/components/admin/admin-query';
import { Screen } from '@/components/system/screen';
import { ScreenHeader } from '@/components/system/screen-header';
import { ListItem } from '@/components/ui';
import { useDisputedMatches } from '@/hooks/use-admin';
import { notificationTime } from '@/lib/notification-text';

/** İtirazlı maçlar, en eski itiraz üstte. */
export default function AdminDisputesScreen() {
  const { t } = useTranslation();
  const disputes = useDisputedMatches();
  return (
    <Screen
      scroll
      header={<ScreenHeader title={t('admin.sections.disputes')} onBack={() => router.back()} />}
    >
      <AdminQuery query={disputes} empty={t('admin.disputes.empty', { returnObjects: true })}>
        {(rows) => (
          <View>
            {rows.map((match, index) => (
              <ListItem
                key={match.match_id}
                title={`${match.player_a_name ?? t('admin.unknownUser')} – ${
                  match.player_b_name ?? t('admin.unknownUser')
                }`}
                subtitle={`${match.dispute_reason ?? ''} · ${notificationTime(match.disputed_at, t)}`}
                divider={index < rows.length - 1}
                onPress={() =>
                  router.push({ pathname: '/admin/dispute/[id]', params: { id: match.match_id } })
                }
              />
            ))}
          </View>
        )}
      </AdminQuery>
    </Screen>
  );
}
