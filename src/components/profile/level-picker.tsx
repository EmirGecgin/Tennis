import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { LevelBars, OptionCard } from '@/components/ui';
import { SELF_LEVELS } from '@/lib/validation/profile';
import type { SelfLevel } from '@/types/domain';

type LevelPickerProps = {
  value: SelfLevel | undefined;
  onChange: (level: SelfLevel) => void;
};

export function LevelPicker({ value, onChange }: LevelPickerProps) {
  const { t } = useTranslation();

  return (
    <View accessibilityRole="radiogroup" className="gap-3">
      {SELF_LEVELS.map((level) => (
        <OptionCard
          key={level}
          title={t(`level.${level}`)}
          description={t(`levelDescription.${level}`)}
          selected={value === level}
          leading={<LevelBars level={level} />}
          onPress={() => onChange(level)}
        />
      ))}
    </View>
  );
}
