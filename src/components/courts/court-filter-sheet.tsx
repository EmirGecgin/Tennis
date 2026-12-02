import { SlidersHorizontal } from 'lucide-react-native';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import {
  Button,
  Chip,
  Icon,
  PressableScale,
  SegmentedControl,
  Sheet,
  surfaceColorClass,
  Text,
  type SheetRef,
} from '@/components/ui';
import {
  COURT_SURFACES,
  countActiveFilters,
  EMPTY_FILTERS,
  matchesFilters,
  toggle,
  type CourtFilters,
  type CourtSetting,
} from '@/lib/court-filters';
import { cn } from '@/lib/utils';
import type { CourtSummary } from '@/types/domain';

/** Başlıktaki filtre düğmesi; seçili filtre sayısını gösterir. */
export function FilterButton({ count, onPress }: { count: number; onPress: () => void }) {
  const { t } = useTranslation();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={count > 0 ? t('courts.filtersA11y', { count }) : t('courts.filters')}
      onPress={onPress}
      className="h-11 w-11 items-center justify-center rounded-full border border-line bg-surface"
    >
      <Icon as={SlidersHorizontal} size={20} />
      {count > 0 ? (
        <View className="absolute -right-1 -top-1 h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1">
          <Text variant="label" className="text-on-accent">
            {count}
          </Text>
        </View>
      ) : null}
    </PressableScale>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="gap-2">
      <Text variant="label">{title}</Text>
      {children}
    </View>
  );
}

export type CourtFilterSheetHandle = { present: () => void };

type CourtFilterSheetProps = {
  ref?: React.Ref<CourtFilterSheetHandle>;
  city: string;
  cities: readonly string[];
  /** Şehirde kortu olan ilçeler. */
  districts: readonly string[];
  courts: readonly CourtSummary[];
  filters: CourtFilters;
  onApply: (city: string, filters: CourtFilters) => void;
};

/**
 * Filtreler taslak olarak tutulur, "N kortu göster" ile uygulanır. Şehir değişince ilçe seçimi
 * sıfırlanır; yeni şehrin sayısı kortlar yüklenince görünür.
 */
export function CourtFilterSheet({
  ref,
  city,
  cities,
  districts,
  courts,
  filters,
  onApply,
}: CourtFilterSheetProps) {
  const { t } = useTranslation();
  const [draftCity, setDraftCity] = React.useState(city);
  const [draft, setDraft] = React.useState(filters);
  const sheetRef = React.useRef<SheetRef>(null);

  // Sayfa her açıldığında uygulanmış filtrelerden başlar; kapatınca taslak atılır.
  React.useImperativeHandle(
    ref,
    () => ({
      present: () => {
        setDraftCity(city);
        setDraft(filters);
        sheetRef.current?.present();
      },
    }),
    [city, filters],
  );

  const sameCity = draftCity === city;
  const matching = sameCity ? courts.filter((court) => matchesFilters(court, draft)).length : null;

  const settings: { value: CourtSetting; label: string }[] = [
    { value: 'any', label: t('courts.filter.settingAny') },
    { value: 'indoor', label: t('courts.indoor') },
    { value: 'outdoor', label: t('courts.outdoor') },
  ];

  return (
    <Sheet ref={sheetRef} title={t('courts.filters')}>
      <Section title={t('courts.filter.surface')}>
        <View className="flex-row flex-wrap gap-2">
          {COURT_SURFACES.map((surface) => (
            <Chip
              key={surface}
              label={t(`surface.${surface}`)}
              selected={draft.surfaces.includes(surface)}
              leading={<View className={cn('h-3 w-3 rounded-full', surfaceColorClass[surface])} />}
              onPress={() =>
                setDraft((current) => ({ ...current, surfaces: toggle(current.surfaces, surface) }))
              }
            />
          ))}
        </View>
      </Section>

      <Section title={t('courts.filter.setting')}>
        <SegmentedControl
          segments={settings}
          value={draft.setting}
          onChange={(setting) => setDraft((current) => ({ ...current, setting }))}
        />
      </Section>

      {cities.length > 1 ? (
        <Section title={t('courts.filter.city')}>
          <View className="flex-row flex-wrap gap-2">
            {cities.map((item) => (
              <Chip
                key={item}
                label={item}
                selected={item === draftCity}
                onPress={() => {
                  setDraftCity(item);
                  setDraft((current) => ({ ...current, districts: [] }));
                }}
              />
            ))}
          </View>
        </Section>
      ) : null}

      {sameCity && districts.length > 0 ? (
        <Section title={t('courts.filter.district')}>
          <View className="flex-row flex-wrap gap-2">
            {districts.map((district) => (
              <Chip
                key={district}
                label={district}
                selected={draft.districts.includes(district)}
                onPress={() =>
                  setDraft((current) => ({
                    ...current,
                    districts: toggle(current.districts, district),
                  }))
                }
              />
            ))}
          </View>
        </Section>
      ) : null}

      <View className="flex-row gap-3 pt-2">
        <Button
          variant="ghost"
          label={t('courts.filter.clear')}
          disabled={countActiveFilters(draft) === 0 && sameCity}
          onPress={() => {
            setDraftCity(city);
            setDraft(EMPTY_FILTERS);
          }}
        />
        <Button
          containerClassName="flex-1"
          label={
            matching === null
              ? t('courts.filter.apply')
              : t('courts.filter.show', { count: matching })
          }
          onPress={() => {
            onApply(draftCity, draft);
            sheetRef.current?.dismiss();
          }}
        />
      </View>
    </Sheet>
  );
}
