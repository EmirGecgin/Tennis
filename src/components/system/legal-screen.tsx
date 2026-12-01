import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/system/screen';
import { ScreenHeader } from '@/components/system/screen-header';
import { Text } from '@/components/ui';

/** Yasal metin sayfası. Metinler hazır olunca `legal.*` anahtarlarına eklenecek. */
export function LegalScreen({ page }: { page: 'privacy' | 'terms' }) {
  const { t } = useTranslation();

  return (
    <Screen scroll header={<ScreenHeader onBack={() => router.back()} />}>
      <Text variant="title">{t(`legal.${page}`)}</Text>
      <Text className="text-text-muted">{t('legal.draft')}</Text>
    </Screen>
  );
}
