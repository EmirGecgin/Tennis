import { Check } from 'lucide-react-native';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, ScrollView, View } from 'react-native';

import { ScreenHeader } from '@/components/system/screen-header';
import { Button, Icon, Input, ListItem, Skeleton, Text } from '@/components/ui';
import { useCourts } from '@/hooks/use-courts';
import { foldTurkish } from '@/lib/locations';

export type PickedCourt = { id: string; name: string; district: string };

type CourtPickerProps = {
  visible: boolean;
  city: string;
  value: PickedCourt | null;
  onSelect: (court: PickedCourt | null) => void;
  onClose: () => void;
};

/** Şehrin kortlarından seçim (Faz 2 listesi); "Kort sonra ayarlanır" da seçilebilir. */
export function CourtPicker({ visible, city, value, onSelect, onClose }: CourtPickerProps) {
  const { t } = useTranslation();
  const courts = useCourts(visible ? city : undefined);
  const [query, setQuery] = React.useState('');

  const needle = foldTurkish(query);
  const results = (courts.data ?? []).filter(
    (court) =>
      foldTurkish(court.name).includes(needle) || foldTurkish(court.district).includes(needle),
  );

  const pick = (court: PickedCourt | null) => {
    onSelect(court);
    setQuery('');
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View className="flex-1 bg-background pt-4">
        <ScreenHeader title={t('request.new.courtPick')} onBack={onClose} />
        <ScrollView
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets
          contentContainerStyle={{ paddingHorizontal: 20, paddingVertical: 16, gap: 16 }}
        >
          <Input
            label={t('request.new.courtSearch')}
            value={query}
            onChangeText={setQuery}
            autoCorrect={false}
            returnKeyType="search"
          />
          <View>
            <ListItem
              title={t('request.new.courtNone')}
              hideChevron
              onPress={() => pick(null)}
              accessibilityState={{ selected: value === null }}
              trailing={
                value === null ? <Icon as={Check} size={20} className="text-primary" /> : null
              }
            />
            {courts.isPending ? (
              <View className="gap-3 pt-3">
                <Skeleton className="h-14" />
                <Skeleton className="h-14" />
              </View>
            ) : courts.isError ? (
              <View className="items-start gap-2 py-4">
                <Text className="text-text-muted">{t('common.loadError.description')}</Text>
                <Button
                  size="sm"
                  variant="outline"
                  label={t('common.retry')}
                  onPress={() => void courts.refetch()}
                />
              </View>
            ) : results.length === 0 ? (
              <Text className="py-4 text-text-muted">{t('request.new.courtEmpty')}</Text>
            ) : (
              results.map((court, index) => (
                <ListItem
                  key={court.id}
                  title={court.name}
                  subtitle={court.district}
                  hideChevron
                  divider={index < results.length - 1}
                  accessibilityState={{ selected: value?.id === court.id }}
                  onPress={() => pick({ id: court.id, name: court.name, district: court.district })}
                  trailing={
                    value?.id === court.id ? (
                      <Icon as={Check} size={20} className="text-primary" />
                    ) : null
                  }
                />
              ))
            )}
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}
