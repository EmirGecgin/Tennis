import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Button, Chip, Sheet, Text, type SheetRef } from '@/components/ui';
import {
  COACH_PRICE_STEPS,
  COACH_RATING_STEPS,
  countCoachFilters,
  EMPTY_COACH_FILTERS,
  type CoachFilters,
} from '@/lib/coach-filters';
import { toggle } from '@/lib/court-filters';
import { formatPriceRange, formatRating } from '@/lib/format';

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="gap-2">
      <Text variant="label">{title}</Text>
      <View className="flex-row flex-wrap gap-2">{children}</View>
    </View>
  );
}

export type CoachFilterSheetHandle = { present: () => void };

type CoachFilterSheetProps = {
  ref?: React.Ref<CoachFilterSheetHandle>;
  filters: CoachFilters;
  districts: readonly string[];
  /** Taslak filtreye uyan hoca sayısı (düğmede gösterilir). */
  countFor: (filters: CoachFilters) => number;
  onApply: (filters: CoachFilters) => void;
};

/** İlçe, fiyat, puan ve doğrulanmış. Taslak "N hocayı göster" ile uygulanır. */
export function CoachFilterSheet({
  ref,
  filters,
  districts,
  countFor,
  onApply,
}: CoachFilterSheetProps) {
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

  return (
    <Sheet ref={sheetRef} title={t('coaches.filters')}>
      <Section title={t('coaches.filter.price')}>
        <Chip
          label={t('coaches.filter.any')}
          selected={draft.maxPrice === null}
          onPress={() => setDraft((d) => ({ ...d, maxPrice: null }))}
        />
        {COACH_PRICE_STEPS.map((price) => (
          <Chip
            key={price}
            label={t('coaches.filter.priceUpTo', { price: formatPriceRange(price) })}
            selected={draft.maxPrice === price}
            onPress={() => setDraft((d) => ({ ...d, maxPrice: price }))}
          />
        ))}
      </Section>

      <Section title={t('coaches.filter.rating')}>
        <Chip
          label={t('coaches.filter.any')}
          selected={draft.minRating === null}
          onPress={() => setDraft((d) => ({ ...d, minRating: null }))}
        />
        {COACH_RATING_STEPS.map((rating) => (
          <Chip
            key={rating}
            label={t('coaches.filter.ratingAtLeast', { rating: formatRating(rating) })}
            selected={draft.minRating === rating}
            onPress={() => setDraft((d) => ({ ...d, minRating: rating }))}
          />
        ))}
      </Section>

      <Section title={t('coaches.filter.trust')}>
        <Chip
          label={t('coaches.filter.verifiedOnly')}
          selected={draft.verifiedOnly}
          onPress={() => setDraft((d) => ({ ...d, verifiedOnly: !d.verifiedOnly }))}
        />
      </Section>

      {districts.length > 1 ? (
        <Section title={t('coaches.filter.district')}>
          {districts.map((district) => (
            <Chip
              key={district}
              label={district}
              selected={draft.districts.includes(district)}
              onPress={() => setDraft((d) => ({ ...d, districts: toggle(d.districts, district) }))}
            />
          ))}
        </Section>
      ) : null}

      <View className="flex-row gap-3 pt-2">
        <Button
          variant="ghost"
          label={t('coaches.filter.clear')}
          disabled={countCoachFilters(draft) === 0}
          onPress={() => setDraft(EMPTY_COACH_FILTERS)}
        />
        <Button
          containerClassName="flex-1"
          label={t('coaches.filter.show', { count: countFor(draft) })}
          onPress={() => {
            onApply(draft);
            sheetRef.current?.dismiss();
          }}
        />
      </View>
    </Sheet>
  );
}
