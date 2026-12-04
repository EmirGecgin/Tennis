import { SlidersHorizontal } from 'lucide-react-native';

import { IconButton } from '@/components/ui/icon-button';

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
    <IconButton
      icon={SlidersHorizontal}
      count={count}
      label={label}
      activeLabel={activeLabel}
      onPress={onPress}
    />
  );
}

export { FilterButton };
