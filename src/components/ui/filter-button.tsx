import { SlidersHorizontal } from 'lucide-react-native';
import { View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Text } from '@/components/ui/text';

type FilterButtonProps = {
  /** Seçili filtre sayısı; 0 ise rozet görünmez. */
  count: number;
  label: string;
  /** Seçim varken okunacak etiket, ör. "Filtreler, 2 seçili". */
  activeLabel: string;
  onPress: () => void;
};

/** Başlıktaki yuvarlak filtre düğmesi. */
function FilterButton({ count, label, activeLabel, onPress }: FilterButtonProps) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={count > 0 ? activeLabel : label}
      onPress={onPress}
      className="h-11 w-11 items-center justify-center rounded-full border border-line bg-surface"
    >
      <Icon as={SlidersHorizontal} size={20} />
      {count > 0 ? (
        <View className="absolute -right-1 -top-1 h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1">
          <Text variant="label" className="text-on-accent">
            {count}
          </Text>
        </View>
      ) : null}
    </PressableScale>
  );
}

export { FilterButton };
