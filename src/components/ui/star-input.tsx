import { Star } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { PressableScale } from '@/components/ui/pressable-scale';
import { haptics } from '@/lib/haptics';
import { useThemeColors } from '@/theme';

type StarInputProps = {
  /** 0: seçilmedi. */
  value: number;
  onChange: (value: number) => void;
};

/** 1–5 yıldız seçimi; her yıldız ayrı düğme (44 pt dokunma alanı). */
function StarInput({ value, onChange }: StarInputProps) {
  const { t } = useTranslation();
  const colors = useThemeColors();

  return (
    <View className="flex-row gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <PressableScale
          key={star}
          accessibilityRole="button"
          accessibilityLabel={t('starInput.a11y', { count: star })}
          accessibilityState={{ selected: star === value }}
          onPress={() => {
            haptics.selection();
            onChange(star);
          }}
          className="h-12 w-12 items-center justify-center"
        >
          <Icon
            as={Star}
            size={34}
            className={star <= value ? 'text-clay' : 'text-text-muted'}
            fill={star <= value ? colors.clay : 'transparent'}
          />
        </PressableScale>
      ))}
    </View>
  );
}

export { StarInput };
