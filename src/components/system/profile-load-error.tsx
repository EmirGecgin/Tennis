import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Screen } from '@/components/system/screen';
import { Button, EmptyState } from '@/components/ui';

type ProfileLoadErrorProps = { onRetry: () => void; onSignOut: () => void };

/** Oturum açık ama profil okunamadı: uygulamanın üstünü kaplar. */
export function ProfileLoadError({ onRetry, onSignOut }: ProfileLoadErrorProps) {
  const { t } = useTranslation();

  return (
    <View className="absolute bottom-0 left-0 right-0 top-0">
      <Screen>
        <EmptyState
          title={t('profile.loadErrorTitle')}
          description={t('profile.loadErrorDescription')}
          action={{ label: t('common.retry'), onPress: onRetry }}
        />
        <Button variant="ghost" label={t('settings.signOut')} onPress={onSignOut} />
      </Screen>
    </View>
  );
}
