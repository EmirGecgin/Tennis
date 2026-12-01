import { Check } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { DAYS, hasSlot, SLOTS, toggleSlot, type Availability } from '@/lib/availability';
import { haptics } from '@/lib/haptics';
import { cn } from '@/lib/utils';

type AvailabilityGridProps = {
  value: Availability;
  /** Verilmezse tablo salt okunur gösterilir. */
  onChange?: (value: Availability) => void;
};

/** Gün × saat dilimi tablosu. */
function AvailabilityGrid({ value, onChange }: AvailabilityGridProps) {
  const { t } = useTranslation();
  const readOnly = !onChange;

  return (
    <View className="gap-1.5">
      <View className="flex-row gap-1.5">
        <View className="w-10" />
        {SLOTS.map((slot) => (
          <View key={slot} className="flex-1">
            <Text variant="label" className="text-text">
              {t(`availability.slot.${slot}`)}
            </Text>
            <Text variant="label">{t(`availability.hours.${slot}`)}</Text>
          </View>
        ))}
      </View>
      {DAYS.map((day) => (
        <View key={day} className="flex-row items-center gap-1.5">
          <Text variant="label" className="w-10">
            {t(`availability.day.${day}`)}
          </Text>
          {SLOTS.map((slot) => {
            const selected = hasSlot(value, day, slot);
            const label = t('availability.cellA11y', {
              day: t(`availability.dayLong.${day}`),
              slot: t(`availability.slot.${slot}`),
            });
            return (
              <Pressable
                key={slot}
                disabled={readOnly}
                accessibilityRole={readOnly ? 'image' : 'checkbox'}
                accessibilityLabel={label}
                accessibilityState={{ checked: selected }}
                onPress={() => {
                  haptics.selection();
                  onChange?.(toggleSlot(value, day, slot));
                }}
                className={cn(
                  'flex-1 items-center justify-center rounded-[10px] border',
                  readOnly ? 'h-8' : 'h-11',
                  selected ? 'border-primary bg-primary' : 'border-line bg-surface',
                )}
              >
                {selected ? <Icon as={Check} size={16} className="text-on-primary" /> : null}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

export { AvailabilityGrid };
