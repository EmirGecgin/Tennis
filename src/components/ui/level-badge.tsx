import { useTranslation } from 'react-i18next';
import { View, type ViewProps } from 'react-native';

import { LevelBars } from '@/components/ui/level-bars';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import type { SelfLevel } from '@/types/domain';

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
      <LevelBars level={level} />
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
