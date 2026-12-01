import { ChevronRight } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, View, type AccessibilityState } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { haptics } from '@/lib/haptics';
import { cn } from '@/lib/utils';

type ListItemProps = {
  title: string;
  subtitle?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  onPress?: () => void;
  /** Listenin son satırında alt çizgi kapatılır. */
  divider?: boolean;
  /** Basılabilir ama başka ekrana götürmeyen satırlarda (seçim) ok gizlenir. */
  hideChevron?: boolean;
  accessibilityState?: AccessibilityState;
  className?: string;
};

function ListItem({
  title,
  subtitle,
  leading,
  trailing,
  onPress,
  divider = true,
  hideChevron = false,
  accessibilityState,
  className,
}: ListItemProps) {
  const content = (
    <View
      className={cn(
        'min-h-14 flex-row items-center gap-3 py-3',
        divider && 'border-b border-line',
        className,
      )}
    >
      {leading}
      <View className="flex-1">
        <Text variant="bodyStrong" numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text variant="caption" numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing}
      {onPress && !hideChevron ? (
        <Icon as={ChevronRight} size={18} className="text-text-muted" />
      ) : null}
    </View>
  );

  if (!onPress) return content;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={accessibilityState}
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      className="active:opacity-60"
    >
      {content}
    </Pressable>
  );
}

export { ListItem };
export type { ListItemProps };
