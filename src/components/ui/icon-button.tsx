import type { LucideIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Text } from '@/components/ui/text';

/** Rozet en fazla iki hane: 10 ve üstü "9+". */
export function badgeText(count: number): string {
  return count > 9 ? '9+' : String(count);
}

type IconButtonProps = {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
  /** Rozetteki sayı; 0 ise rozet görünmez. */
  count?: number;
  /** Rozet varken okunacak etiket, ör. "Bildirimler, 3 okunmamış". */
  activeLabel?: string;
};

/** Başlıktaki yuvarlak ikon düğmesi (filtre, bildirimler); isteğe bağlı sayı rozeti. */
function IconButton({ icon, label, onPress, count = 0, activeLabel }: IconButtonProps) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={count > 0 && activeLabel ? activeLabel : label}
      onPress={onPress}
      className="h-11 w-11 items-center justify-center rounded-full border border-line bg-surface"
    >
      <Icon as={icon} size={20} />
      {count > 0 ? (
        <View className="absolute -right-1 -top-1 h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1">
          <Text variant="label" className="text-on-accent">
            {badgeText(count)}
          </Text>
        </View>
      ) : null}
    </PressableScale>
  );
}

export { IconButton };
