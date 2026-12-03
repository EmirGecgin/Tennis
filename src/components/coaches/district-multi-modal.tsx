import { Check } from 'lucide-react-native';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, ScrollView, View } from 'react-native';

import { ScreenHeader } from '@/components/system/screen-header';
import { Button, Icon, Input, ListItem, Skeleton, Text } from '@/components/ui';
import { useDistricts } from '@/hooks/use-districts';
import { searchDistricts } from '@/lib/locations';
import { COACH_DISTRICTS_MAX } from '@/lib/validation/coach';

type DistrictMultiModalProps = {
  visible: boolean;
  /** Hocanın şehri; ilçeler yalnızca buradan seçilir. */
  city: string;
  value: string[];
  onChange: (districts: string[]) => void;
  onClose: () => void;
};

/** Ders verilen ilçeler: aranabilir, çoklu seçim, en fazla 10. */
export function DistrictMultiModal({
  visible,
  city,
  value,
  onChange,
  onClose,
}: DistrictMultiModalProps) {
  const { t } = useTranslation();
  const districts = useDistricts();
  const [query, setQuery] = React.useState('');
  const full = value.length >= COACH_DISTRICTS_MAX;

  const toggle = (name: string) => {
    if (value.includes(name)) onChange(value.filter((item) => item !== name));
    else if (!full) onChange([...value, name]);
  };

  const results = districts.data ? searchDistricts(districts.data, city, query) : [];

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
      onDismiss={() => setQuery('')}
    >
      <View className="flex-1 bg-background pt-4">
        <ScreenHeader
          title={t('coachForm.districtsPick', { city })}
          onBack={onClose}
          action={<Button variant="ghost" size="sm" label={t('common.done')} onPress={onClose} />}
        />
        <ScrollView
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 16, gap: 12 }}
        >
          <Input
            label={t('profileForm.districtSearch')}
            value={query}
            onChangeText={setQuery}
            autoCorrect={false}
            returnKeyType="search"
            hint={t('coachForm.districtsCount', { count: value.length, max: COACH_DISTRICTS_MAX })}
          />
          {!districts.data ? (
            districts.isError ? (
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
                <Skeleton className="h-[52px] w-full" />
                <Skeleton className="h-40 w-full" />
              </View>
            )
          ) : results.length === 0 ? (
            <Text className="py-4 text-text-muted">{t('profileForm.districtEmpty')}</Text>
          ) : (
            <View>
              {results.map((name, index) => {
                const selected = value.includes(name);
                return (
                  <ListItem
                    key={name}
                    title={name}
                    divider={index < results.length - 1}
                    accessibilityState={{ selected, disabled: !selected && full }}
                    onPress={() => toggle(name)}
                    hideChevron
                    className={!selected && full ? 'opacity-40' : undefined}
                    trailing={
                      selected ? <Icon as={Check} size={20} className="text-primary" /> : null
                    }
                  />
                );
              })}
            </View>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}
