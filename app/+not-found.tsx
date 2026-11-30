import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { Screen } from '@/components/system/screen';
import { EmptyState } from '@/components/ui';

export default function NotFoundScreen() {
  const { t } = useTranslation();

  return (
    <Screen className="justify-center">
      <EmptyState
        title={t('notFound.title')}
        description={t('notFound.description')}
        action={{ label: t('notFound.action'), onPress: () => router.replace('/') }}
      />
    </Screen>
  );
}
