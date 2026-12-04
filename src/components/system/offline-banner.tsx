import { WifiOff } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, Text } from '@/components/ui';
import { useOnline } from '@/hooks/use-online';

/**
 * Bağlantı yokken ekranın üstünde ince şerit (karar 10). Dokunuşları engellemez;
 * bağlantı gelince sorgular kendiliğinden devam eder, şerit kaybolur.
 */
export function OfflineBanner() {
  const { t } = useTranslation();
  const online = useOnline();
  const insets = useSafeAreaInsets();

  if (online) return null;

  return (
    <View
      pointerEvents="none"
      className="absolute inset-x-0 items-center px-4"
      style={{ top: insets.top + 4 }}
    >
      <Animated.View entering={FadeInUp.duration(180)} exiting={FadeOutUp.duration(180)}>
        <View
          className="flex-row items-center gap-2 rounded-full bg-court px-4 py-2"
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          testID="offline-banner"
        >
          <Icon as={WifiOff} size={16} className="text-on-court" />
          <Text variant="caption" className="text-on-court">
            {t('offline.banner')}
          </Text>
        </View>
      </Animated.View>
    </View>
  );
}
