import { View } from 'react-native';

import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

type StepProgressProps = {
  /** 1'den başlar. */
  current: number;
  total: number;
  accessibilityLabel: string;
  className?: string;
};

/** Adım göstergesi: tabela rakamı ve eşit parçalı çizgi. */
function StepProgress({ current, total, accessibilityLabel, className }: StepProgressProps) {
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ min: 1, max: total, now: current }}
      className={cn('flex-row items-center gap-3', className)}
    >
      <View className="flex-1 flex-row gap-1">
        {Array.from({ length: total }, (_, index) => (
          <View
            key={index}
            className={cn('h-1 flex-1 rounded-full', index < current ? 'bg-primary' : 'bg-line')}
          />
        ))}
      </View>
      <Text variant="numeric" className="text-text-muted">
        {current}/{total}
      </Text>
    </View>
  );
}

export { StepProgress };
