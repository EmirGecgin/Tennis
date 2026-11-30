import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ConnectionStatus } from '@/components/system/connection-status';
import { Screen } from '@/components/system/screen';
import { Button, CourtLines, Text } from '@/components/ui';
import { APP_NAME } from '@/lib/constants';
import { useThemeColors } from '@/theme';

/** Faz 0 geçici açılış ekranı; Faz 1'de sekme yapısıyla değişecek. */
export default function HomeScreen() {
  const { t } = useTranslation();
  const colors = useThemeColors();

  return (
    <Screen className="justify-between">
      <View className="h-80 justify-end overflow-hidden rounded-card-lg bg-court p-5">
        <CourtLines
          fit="meet"
          color={colors.onCourt}
          opacity={0.3}
          className="bottom-28 left-5 right-5 top-5"
        />
        <Text variant="hero" className="text-on-court">
          {APP_NAME}
        </Text>
        <Text variant="subheading" className="text-on-court">
          {t('home.tagline')}
        </Text>
      </View>
      <View className="gap-4">
        <ConnectionStatus />
        {__DEV__ ? (
          <Button label={t('home.openCatalog')} onPress={() => router.push('/dev/catalog')} />
        ) : null}
      </View>
    </Screen>
  );
}
