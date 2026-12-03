import { Star } from 'lucide-react-native';
import { View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { useThemeColors } from '@/theme';

type StarRatingProps = {
  /** 0–5; ancak ,75 ve üstü bir üst yıldıza tamamlanır (4,5 dört yıldız görünür). */
  value: number;
  size?: number;
  /** Ekran okuyucu metni (ör. "5 üzerinden 4"). Verilmezse yıldızlar okunmaz. */
  accessibilityLabel?: string;
};

/** Salt gösterim: dolu yıldızlar kil renginde, boşlar çizgi. */
function StarRating({ value, size = 14, accessibilityLabel }: StarRatingProps) {
  const colors = useThemeColors();
  const filled = Math.floor(value + 0.25);

  return (
    <View
      accessible={Boolean(accessibilityLabel)}
      accessibilityLabel={accessibilityLabel}
      importantForAccessibility={accessibilityLabel ? 'yes' : 'no-hide-descendants'}
      className="flex-row gap-0.5"
    >
      {[1, 2, 3, 4, 5].map((index) => (
        <Icon
          key={index}
          as={Star}
          size={size}
          className={index <= filled ? 'text-clay' : 'text-text-muted'}
          fill={index <= filled ? colors.clay : 'transparent'}
        />
      ))}
    </View>
  );
}

export { StarRating };
