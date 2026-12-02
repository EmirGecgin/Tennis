import { View } from 'react-native';

import { PressableScale } from '@/components/ui/pressable-scale';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

type ScorePickerProps = {
  /** Satırın üstündeki ad; ekran okuyucuda her seçeneğin başına eklenir. */
  label: string;
  value: number;
  onChange: (value: number) => void;
  /** Seçenekler 0…max (set için 7). */
  max?: number;
  /** Seti kazanan satır vurgulu, kaybeden soluk. */
  emphasis?: 'win' | 'lose' | 'none';
  className?: string;
};

/**
 * Tek dokunuşla oyun sayısı: 0–7 arası tabela rakamları yan yana. Set skoru iki satırla
 * (her oyuncuya bir satır) iki dokunuşta girilir.
 */
function ScorePicker({
  label,
  value,
  onChange,
  max = 7,
  emphasis = 'none',
  className,
}: ScorePickerProps) {
  const options = Array.from({ length: max + 1 }, (_, index) => index);

  return (
    <View className={cn('gap-1.5', className)}>
      <Text
        variant="label"
        numberOfLines={1}
        className={cn(emphasis === 'win' && 'text-text', emphasis === 'lose' && 'opacity-70')}
      >
        {label}
      </Text>
      <View accessibilityRole="radiogroup" accessibilityLabel={label} className="flex-row gap-1">
        {options.map((option) => {
          const selected = option === value;
          return (
            <PressableScale
              key={option}
              accessibilityRole="radio"
              accessibilityLabel={`${label}, ${option}`}
              accessibilityState={{ selected }}
              haptic="selection"
              onPress={() => onChange(option)}
              containerClassName="flex-1"
              className={cn(
                'h-11 items-center justify-center rounded-[12px] border',
                selected ? 'border-primary bg-primary' : 'border-line bg-surface',
              )}
            >
              <Text
                variant="numeric"
                style={{ fontVariant: ['tabular-nums'] }}
                className={selected ? 'text-on-primary' : 'text-text'}
              >
                {option}
              </Text>
            </PressableScale>
          );
        })}
      </View>
    </View>
  );
}

export { ScorePicker };
export type { ScorePickerProps };
