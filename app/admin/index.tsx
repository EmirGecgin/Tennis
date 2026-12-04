import { router, type Href } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Screen } from '@/components/system/screen';
import { ScreenHeader } from '@/components/system/screen-header';
import { Badge, ListItem, Skeleton, Text } from '@/components/ui';
import { useAdminCounts } from '@/hooks/use-admin';

type Section = {
  key: 'reports' | 'coaches' | 'courts' | 'disputes' | 'users' | 'feedback';
  href: Href;
  /** Bekleyen iş sayısı gösterilen bölüm. */
  counted?: boolean;
  count?: number;
};

/** Ayarlar > Yönetim: yalnızca admin. Sayılar bekleyen işleri gösterir. */
export default function AdminScreen() {
  const { t } = useTranslation();
  const counts = useAdminCounts();
  const c = counts.data;

  const sections: Section[] = [
    { key: 'reports', href: '/admin/reports', counted: true, count: c?.open_reports },
    { key: 'coaches', href: '/admin/coaches', counted: true, count: c?.pending_coaches },
    { key: 'courts', href: '/admin/courts', counted: true, count: c?.pending_courts },
    { key: 'disputes', href: '/admin/disputes', counted: true, count: c?.disputed_matches },
    { key: 'users', href: '/admin/users' },
    { key: 'feedback', href: '/admin/feedback' },
  ];

  return (
    <Screen scroll header={<ScreenHeader title={t('admin.title')} onBack={() => router.back()} />}>
      {counts.isError ? (
        <Text variant="caption" className="text-danger" accessibilityLiveRegion="polite">
          {t('admin.error.description')}
        </Text>
      ) : null}
      <View>
        {sections.map((section, index) => (
          <ListItem
            key={section.key}
            title={t(`admin.sections.${section.key}`)}
            subtitle={
              section.key === 'feedback' && c
                ? t('admin.feedbackRecent', { count: c.feedback_7d })
                : undefined
            }
            divider={index < sections.length - 1}
            onPress={() => router.push(section.href)}
            trailing={
              counts.isPending && section.counted ? (
                <Skeleton className="h-6 w-8" />
              ) : section.count ? (
                <Badge
                  tone="accent"
                  label={String(section.count)}
                  accessibilityLabel={t('admin.pendingA11y', { count: section.count })}
                />
              ) : null
            }
          />
        ))}
      </View>
    </Screen>
  );
}
