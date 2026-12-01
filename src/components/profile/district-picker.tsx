import { Check } from 'lucide-react-native';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button, Chip, Icon, Input, ListItem, Skeleton, Text } from '@/components/ui';
import { useDistricts } from '@/hooks/use-districts';
import { listCities, searchDistricts } from '@/lib/locations';

type DistrictPickerProps = {
  city: string;
  district: string;
  onCityChange: (city: string) => void;
  onDistrictChange: (district: string) => void;
};

/** Şehir çipleri ve aranabilir ilçe listesi. Kaydırma, içinde bulunduğu ekrana aittir. */
export function DistrictPicker({
  city,
  district,
  onCityChange,
  onDistrictChange,
}: DistrictPickerProps) {
  const { t } = useTranslation();
  const districts = useDistricts();
  const [query, setQuery] = React.useState('');

  if (!districts.data) {
    return districts.isError ? (
      <View className="items-start gap-3">
        <Text accessibilityLiveRegion="polite">{t('profileForm.districtsError')}</Text>
        <Button
          variant="secondary"
          label={t('common.retry')}
          loading={districts.isFetching}
          onPress={() => districts.refetch()}
        />
      </View>
    ) : (
      <View accessible accessibilityLabel={t('common.loading')} className="gap-3">
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-[52px] w-full" />
        <Skeleton className="h-40 w-full" />
      </View>
    );
  }

  const results = searchDistricts(districts.data, city, query);

  return (
    <View className="gap-4">
      <View accessibilityLabel={t('profileForm.city')} className="flex-row flex-wrap gap-2">
        {listCities(districts.data).map((name) => (
          <Chip
            key={name}
            label={name}
            selected={name === city}
            onPress={() => {
              if (name === city) return;
              setQuery('');
              onCityChange(name);
            }}
          />
        ))}
      </View>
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
            {results.map((name, index) => (
              <ListItem
                key={`${city}-${name}`}
                title={name}
                divider={index < results.length - 1}
                accessibilityState={{ selected: name === district }}
                onPress={() => onDistrictChange(name)}
                hideChevron
                trailing={
                  name === district ? <Icon as={Check} size={20} className="text-primary" /> : null
                }
              />
            ))}
          </View>
        )}
      </View>
    </View>
  );
}
