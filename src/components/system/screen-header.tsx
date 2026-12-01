import { ChevronLeft } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Icon, PressableScale, Text } from '@/components/ui';

type ScreenHeaderProps = {
  title?: string;
  onBack?: () => void;
  /** Sağdaki ikincil eylem. */
  action?: ReactNode;
  children?: ReactNode;
};

/** Geri düğmesi, isteğe bağlı başlık ve sağ eylem. */
export function ScreenHeader({ title, onBack, action, children }: ScreenHeaderProps) {
  const { t } = useTranslation();

  return (
    <View className="gap-1 px-5 pt-1">
      <View className="min-h-11 flex-row items-center gap-3">
        {onBack ? (
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={t('common.back')}
            onPress={onBack}
            containerClassName="-ml-3"
            className="h-11 w-11 items-center justify-center"
          >
            <Icon as={ChevronLeft} size={26} />
          </PressableScale>
        ) : null}
        <View className="flex-1">
          {title ? (
            <Text variant="heading" numberOfLines={1}>
              {title}
            </Text>
          ) : null}
        </View>
        {action}
      </View>
      {children}
    </View>
  );
}
