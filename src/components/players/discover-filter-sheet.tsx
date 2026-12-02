import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button, Chip, SegmentedControl, Sheet, Text, type SheetRef } from '@/components/ui';
import { DAYS, SLOTS } from '@/lib/availability';
import { toggle } from '@/lib/court-filters';
import {
  countDiscoverFilters,
  EMPTY_DISCOVER_FILTERS,
  type DiscoverFilters,
  type PlayFilter,
} from '@/lib/matchmaking';
import { SELF_LEVELS } from '@/lib/validation/profile';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="gap-2">
      <Text variant="label">{title}</Text>
      {children}
    </View>
  );
}

export type DiscoverFilterSheetHandle = { present: () => void };

type DiscoverFilterSheetProps = {
  ref?: React.Ref<DiscoverFilterSheetHandle>;
  filters: DiscoverFilters;
  districts: readonly string[];
  /** Taslak filtreye uyan oyuncu sayısı (düğmede gösterilir). */
  countFor: (filters: DiscoverFilters) => number;
  onApply: (filters: DiscoverFilters) => void;
};

/** Seviye, oyun türü, gün/saat ve ilçe. Taslak "N oyuncuyu göster" ile uygulanır. */
export function DiscoverFilterSheet({
  ref,
  filters,
  districts,
  countFor,
  onApply,
}: DiscoverFilterSheetProps) {
  const { t } = useTranslation();
  const [draft, setDraft] = React.useState(filters);
  const sheetRef = React.useRef<SheetRef>(null);

  React.useImperativeHandle(
    ref,
    () => ({
      present: () => {
        setDraft(filters);
        sheetRef.current?.present();
      },
    }),
    [filters],
  );

  const plays: { value: PlayFilter; label: string }[] = [
    { value: 'any', label: t('discover.filter.playAny') },
    { value: 'singles', label: t('plays.singles') },
    { value: 'doubles', label: t('plays.doubles') },
  ];

  return (
    <Sheet ref={sheetRef} title={t('discover.filters')}>
      <Section title={t('discover.filter.level')}>
        <View className="flex-row flex-wrap gap-2">
          {SELF_LEVELS.map((level) => (
            <Chip
              key={level}
              label={t(`level.${level}`)}
              selected={draft.levels.includes(level)}
              onPress={() => setDraft((d) => ({ ...d, levels: toggle(d.levels, level) }))}
            />
          ))}
        </View>
      </Section>

      <Section title={t('discover.filter.play')}>
        <SegmentedControl
          segments={plays}
          value={draft.play}
          onChange={(play) => setDraft((d) => ({ ...d, play }))}
        />
      </Section>

      <Section title={t('discover.filter.days')}>
        <View className="flex-row flex-wrap gap-2">
          {DAYS.map((day) => (
            <Chip
              key={day}
              label={t(`availability.day.${day}`)}
              selected={draft.days.includes(day)}
              onPress={() => setDraft((d) => ({ ...d, days: toggle(d.days, day) }))}
            />
          ))}
        </View>
        <View className="flex-row flex-wrap gap-2">
          {SLOTS.map((slot) => (
            <Chip
              key={slot}
              label={t(`availability.slot.${slot}`)}
              selected={draft.slots.includes(slot)}
              onPress={() => setDraft((d) => ({ ...d, slots: toggle(d.slots, slot) }))}
            />
          ))}
        </View>
      </Section>

      {districts.length > 1 ? (
        <Section title={t('discover.filter.district')}>
          <View className="flex-row flex-wrap gap-2">
            {districts.map((district) => (
              <Chip
                key={district}
                label={district}
                selected={draft.districts.includes(district)}
                onPress={() =>
                  setDraft((d) => ({ ...d, districts: toggle(d.districts, district) }))
                }
              />
            ))}
          </View>
        </Section>
      ) : null}

      <View className="flex-row gap-3 pt-2">
        <Button
          variant="ghost"
          label={t('discover.filter.clear')}
          disabled={countDiscoverFilters(draft) === 0}
          onPress={() => setDraft(EMPTY_DISCOVER_FILTERS)}
        />
        <Button
          containerClassName="flex-1"
          label={t('discover.filter.show', { count: countFor(draft) })}
          onPress={() => {
            onApply(draft);
            sheetRef.current?.dismiss();
          }}
        />
      </View>
    </Sheet>
  );
}
