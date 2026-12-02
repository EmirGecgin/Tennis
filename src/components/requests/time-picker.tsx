import { X } from 'lucide-react-native';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { formatProposedTime } from '@/components/requests/format';
import { Chip, Icon, PressableScale, Text } from '@/components/ui';
import { parseAvailability } from '@/lib/availability';
import {
  bookingDays,
  formatMinutes,
  slotOf,
  startTimes,
  toUtcIso,
  type LocalDate,
} from '@/lib/time-slots';
import { MAX_PROPOSED_TIMES } from '@/lib/validation/request';
import type { ProfileRow } from '@/types/domain';

type TimePickerProps = {
  /** Seçili saatler (UTC ISO). */
  value: string[];
  onChange: (value: string[]) => void;
  /** Karşı tarafın müsaitliği: uyan saatler işaretlenir. Açık ilanda yok. */
  availability?: ProfileRow['availability'];
  error?: string;
};

/**
 * Kendi çip tabanlı seçicimiz (native paket yok): üstte 14 gün, altta o günün yarım saatlik
 * başlangıçları, en altta seçilenler. En fazla 3 saat.
 */
export function TimePicker({ value, onChange, availability, error }: TimePickerProps) {
  const { t } = useTranslation();
  const days = React.useMemo(() => bookingDays(), []);
  // Bugün öneri kalmadıysa yarından başla.
  const [date, setDate] = React.useState<LocalDate>(
    () => days.find((day) => startTimes(day.date).length > 0)?.date ?? days[1]!.date,
  );
  const selectedDay = days.find((day) => day.date === date);
  const times = startTimes(date);
  const free = availability ? parseAvailability(availability) : null;
  const full = value.length >= MAX_PROPOSED_TIMES;

  const dayLabel = (offset: number, fallback: string) =>
    offset === 0 ? t('time.today') : offset === 1 ? t('time.tomorrow') : fallback;

  return (
    <View className="gap-3">
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="-mx-5"
        contentContainerClassName="gap-2 px-5"
      >
        {days.map((day) => (
          <Chip
            key={day.date}
            label={dayLabel(day.offset, `${t(`availability.day.${day.day}`)} ${day.dayOfMonth}`)}
            selected={day.date === date}
            onPress={() => setDate(day.date)}
          />
        ))}
      </ScrollView>

      <View className="flex-row flex-wrap gap-2">
        {times.map((minutes) => {
          const iso = toUtcIso(date, minutes);
          const selected = value.includes(iso);
          const matches = Boolean(
            free && selectedDay && free[selectedDay.day]?.includes(slotOf(minutes)),
          );
          return (
            <Chip
              key={iso}
              label={formatMinutes(minutes)}
              selected={selected}
              disabled={!selected && full}
              accessibilityHint={matches ? t('request.new.available') : undefined}
              leading={
                matches ? (
                  <View
                    className={
                      selected
                        ? 'h-2 w-2 rounded-full bg-accent'
                        : 'h-2 w-2 rounded-full bg-success'
                    }
                  />
                ) : undefined
              }
              onPress={() =>
                onChange(
                  selected
                    ? value.filter((item) => item !== iso)
                    : [...value, iso].sort((a, b) => Date.parse(a) - Date.parse(b)),
                )
              }
            />
          );
        })}
      </View>

      {value.length > 0 ? (
        <View className="flex-row flex-wrap gap-2">
          {value.map((iso) => {
            const label = formatProposedTime(iso, t);
            return (
              <PressableScale
                key={iso}
                accessibilityRole="button"
                accessibilityLabel={t('request.new.removeTime', { time: label })}
                onPress={() => onChange(value.filter((item) => item !== iso))}
                className="h-11 flex-row items-center gap-2 rounded-full bg-court px-4"
              >
                <Text variant="bodyMedium" className="text-on-court">
                  {label}
                </Text>
                <Icon as={X} size={16} className="text-on-court" />
              </PressableScale>
            );
          })}
        </View>
      ) : null}

      {error ? (
        <Text variant="caption" accessibilityLiveRegion="polite" className="text-danger">
          {error}
        </Text>
      ) : (
        <Text variant="caption">
          {free ? t('request.new.availableHint') : t('request.new.timesHint')}
        </Text>
      )}
    </View>
  );
}
