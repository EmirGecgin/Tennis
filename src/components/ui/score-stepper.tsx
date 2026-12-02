import { Minus, Plus } from 'lucide-react-native';
import { View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Text } from '@/components/ui/text';
import { haptics } from '@/lib/haptics';
import { cn } from '@/lib/utils';

type ScoreStepperProps = {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max: number;
  /** Ekran okuyucu için: "Zeynep, 6". */
  label: string;
  decreaseLabel: string;
  increaseLabel: string;
  /** Kazanılan sayı vurgulu, kaybedilen soluk. */
  emphasis?: 'win' | 'lose' | 'none';
  className?: string;
};

/** Tabela tarzı sayaç: büyük rakam, altında 44pt'lik − ve + düğmeleri. */
function ScoreStepper({
  value,
  onChange,
  min = 0,
  max,
  label,
  decreaseLabel,
  increaseLabel,
  emphasis = 'none',
  className,
}: ScoreStepperProps) {
  const step = (delta: number) => {
    const next = Math.min(max, Math.max(min, value + delta));
    if (next === value) return;
    haptics.tap();
    onChange(next);
  };

  return (
    <View
      className={cn('items-center gap-1', className)}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ min, max, now: value }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(event) => step(event.nativeEvent.actionName === 'increment' ? 1 : -1)}
    >
      <Text
        variant="stat"
        className={cn('tabular-nums', emphasis === 'lose' && 'text-text-muted')}
        style={{ fontVariant: ['tabular-nums'] }}
      >
        {value}
      </Text>
      <View className="flex-row gap-2">
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={decreaseLabel}
          disabled={value <= min}
          onPress={() => step(-1)}
          className={cn(
            'h-11 w-11 items-center justify-center rounded-full border border-line bg-surface',
            value <= min && 'opacity-40',
          )}
        >
          <Icon as={Minus} size={18} />
        </PressableScale>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={increaseLabel}
          disabled={value >= max}
          onPress={() => step(1)}
          className={cn(
            'h-11 w-11 items-center justify-center rounded-full border border-line bg-surface',
            value >= max && 'opacity-40',
          )}
        >
          <Icon as={Plus} size={18} />
        </PressableScale>
      </View>
    </View>
  );
}

export { ScoreStepper };
export type { ScoreStepperProps };
