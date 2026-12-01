import { Check } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { PressableScale, type PressableScaleProps } from '@/components/ui/pressable-scale';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

type OptionCardProps = Omit<PressableScaleProps, 'children'> & {
  title: string;
  description?: string;
  selected: boolean;
  /** `checkbox`: birden fazla seçilebilir; `radio`: tek seçim. */
  selection?: 'radio' | 'checkbox';
  leading?: ReactNode;
};

/** Açıklamalı seçim kartı. Seçim hem çerçeveyle hem işaretle gösterilir. */
function OptionCard({
  title,
  description,
  selected,
  selection = 'radio',
  leading,
  ...props
}: OptionCardProps) {
  return (
    <PressableScale
      accessibilityRole={selection}
      accessibilityLabel={description ? `${title}. ${description}` : title}
      accessibilityState={{ checked: selected }}
      haptic="selection"
      className={cn(
        'min-h-16 flex-row items-center gap-4 rounded-card border-2 bg-surface px-4 py-3',
        selected ? 'border-primary' : 'border-line',
      )}
      {...props}
    >
      {leading}
      <View className="flex-1 gap-0.5">
        <Text variant="subheading">{title}</Text>
        {description ? <Text variant="caption">{description}</Text> : null}
      </View>
      <View
        className={cn(
          'h-6 w-6 items-center justify-center border-2',
          selection === 'radio' ? 'rounded-full' : 'rounded-md',
          selected ? 'border-primary bg-primary' : 'border-line',
        )}
      >
        {selected ? <Icon as={Check} size={14} className="text-on-primary" /> : null}
      </View>
    </PressableScale>
  );
}

export { OptionCard };
export type { OptionCardProps };
