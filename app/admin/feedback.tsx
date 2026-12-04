import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AdminQuery } from '@/components/admin/admin-query';
import { Screen } from '@/components/system/screen';
import { ScreenHeader } from '@/components/system/screen-header';
import { Card, Text } from '@/components/ui';
import { useAdminFeedback } from '@/hooks/use-admin';
import { formatDateTime } from '@/lib/admin';

const PLATFORMS = ['ios', 'android', 'web'] as const;

/** Kullanıcıların Ayarlar'dan gönderdiği geri bildirimler, en yeni üstte (son 200). */
export default function AdminFeedbackScreen() {
  const { t } = useTranslation();
  const feedback = useAdminFeedback();
  return (
    <Screen
      scroll
      header={<ScreenHeader title={t('admin.sections.feedback')} onBack={() => router.back()} />}
    >
      <AdminQuery query={feedback} empty={t('admin.feedback.empty', { returnObjects: true })}>
        {(rows) => (
          <View className="gap-3">
            {rows.map((item) => {
              const platform = PLATFORMS.find((value) => value === item.platform);
              const meta = [
                item.full_name ?? t('admin.unknownUser'),
                platform ? t(`admin.feedback.platform.${platform}`) : null,
                item.app_version,
                formatDateTime(item.created_at, t),
              ].filter(Boolean);
              return (
                <Card key={item.feedback_id} className="gap-2">
                  <Text selectable>{item.body}</Text>
                  <Text variant="caption">{meta.join(' · ')}</Text>
                </Card>
              );
            })}
          </View>
        )}
      </AdminQuery>
    </Screen>
  );
}
