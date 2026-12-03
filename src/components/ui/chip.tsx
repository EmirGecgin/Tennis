import type { ReactNode } from 'react';

import { PressableScale, type PressableScaleProps } from '@/components/ui/pressable-scale';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

type ChipProps = Omit<PressableScaleProps, 'children'> & {
  label: string;
  selected?: boolean;
  leading?: ReactNode;
  /** Etiketin sağında (ör. kaldırma işareti). */
  trailing?: ReactNode;
};

/** Filtre ve seçim çipi: tam yuvarlak, en az 44pt. */
function Chip({ label, selected = false, leading, trailing, disabled, ...props }: ChipProps) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected, disabled: Boolean(disabled) }}
      disabled={disabled}
      haptic="selection"
      className={cn(
        'h-11 flex-row items-center gap-2 rounded-full border px-4',
        selected ? 'border-primary bg-primary' : 'border-line bg-surface',
        disabled && 'opacity-40',
      )}
      {...props}
    >
      {leading}
      <Text variant="bodyMedium" className={selected ? 'text-on-primary' : 'text-text'}>
        {label}
      </Text>
      {trailing}
    </PressableScale>
  );
}

export { Chip };
export type { ChipProps };
