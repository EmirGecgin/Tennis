import { Check } from 'lucide-react-native';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Icon, Input, ListItem, Text } from '@/components/ui';
import { searchDistricts, type District } from '@/lib/districts';

type DistrictPickerProps = {
  value: District | undefined;
  onChange: (district: District) => void;
};

/** Aranabilir İstanbul ilçe listesi. Kaydırma, içinde bulunduğu ekrana aittir. */
export function DistrictPicker({ value, onChange }: DistrictPickerProps) {
  const { t } = useTranslation();
  const [query, setQuery] = React.useState('');
  const results = searchDistricts(query);

  return (
    <View className="gap-2">
      <Input
        label={t('profileForm.districtSearch')}
        value={query}
        onChangeText={setQuery}
        autoCorrect={false}
        returnKeyType="search"
      />
      {results.length === 0 ? (
        <Text className="py-4 text-text-muted">{t('profileForm.districtEmpty')}</Text>
      ) : (
        <View>
          {results.map((district, index) => (
            <ListItem
              key={district}
              title={district}
              divider={index < results.length - 1}
              accessibilityState={{ selected: district === value }}
              onPress={() => onChange(district)}
              hideChevron
              trailing={
                district === value ? <Icon as={Check} size={20} className="text-primary" /> : null
              }
            />
          ))}
        </View>
      )}
    </View>
  );
}
