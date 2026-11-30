import { useTranslation } from 'react-i18next';
import { View, type ViewProps } from 'react-native';

import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import type { SelfLevel } from '@/types/domain';

const LEVEL_STEPS: Record<SelfLevel, number> = {
  beginner: 1,
  intermediate: 2,
  advanced: 3,
  pro: 4,
};

const BAR_HEIGHTS = ['h-1.5', 'h-2.5', 'h-3.5', 'h-[18px]'] as const;

type LevelBadgeProps = ViewProps & { level: SelfLevel; elo?: number };

/** Seviye dört basamaklı çubukla, Elo tabela rakamıyla gösterilir. */
function LevelBadge({ level, elo, className, ...props }: LevelBadgeProps) {
  const { t } = useTranslation();
  const name = t(`level.${level}`);

  return (
    <View
      accessible
      accessibilityLabel={
        elo === undefined
          ? t('levelOnly.a11y', { level: name })
          : t('level.a11y', { level: name, elo })
      }
      className={cn('flex-row items-center gap-2 self-start', className)}
      {...props}
    >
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
      <Text variant="label" className="text-text">
        {name}
      </Text>
      {elo === undefined ? null : (
        <View className="flex-row items-baseline gap-1 border-l border-line pl-2">
          <Text variant="numeric">{elo}</Text>
          <Text variant="label">{t('level.elo')}</Text>
        </View>
      )}
    </View>
  );
}

export { LevelBadge };
