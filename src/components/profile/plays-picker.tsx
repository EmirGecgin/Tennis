import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { OptionCard, Text } from '@/components/ui';

type PlaysPickerProps = {
  singles: boolean;
  doubles: boolean;
  onChange: (value: { singles: boolean; doubles: boolean }) => void;
  error?: string;
};

export function PlaysPicker({ singles, doubles, onChange, error }: PlaysPickerProps) {
  const { t } = useTranslation();

  return (
    <View className="gap-3">
      <OptionCard
        selection="checkbox"
        title={t('plays.singles')}
        description={t('plays.singlesDescription')}
        selected={singles}
        onPress={() => onChange({ singles: !singles, doubles })}
      />
      <OptionCard
        selection="checkbox"
        title={t('plays.doubles')}
        description={t('plays.doublesDescription')}
        selected={doubles}
        onPress={() => onChange({ singles, doubles: !doubles })}
      />
      {error ? (
        <Text variant="caption" accessibilityLiveRegion="polite" className="text-danger">
          {error}
        </Text>
      ) : null}
    </View>
  );
}
