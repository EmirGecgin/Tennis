import { View } from 'react-native';

import { cn } from '@/lib/utils';
import type { SelfLevel } from '@/types/domain';

const LEVEL_STEPS: Record<SelfLevel, number> = {
  beginner: 1,
  intermediate: 2,
  advanced: 3,
  pro: 4,
};

const BAR_HEIGHTS = ['h-1.5', 'h-2.5', 'h-3.5', 'h-[18px]'] as const;

/** Seviyenin dört basamaklı çubuk gösterimi. */
function LevelBars({ level }: { level: SelfLevel }) {
  return (
    <View className="h-[18px] flex-row items-end gap-[3px]">
      {BAR_HEIGHTS.map((height, index) => (
        <View
          key={height}
          className={cn(
            'w-1 rounded-[1px]',
            height,
            index < LEVEL_STEPS[level] ? 'bg-primary' : 'bg-line',
          )}
        />
      ))}
    </View>
  );
}

export { LevelBars };
