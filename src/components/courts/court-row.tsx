import type { TFunction } from 'i18next';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Badge, surfaceColorClass, Text } from '@/components/ui';
import type { RankedCourt } from '@/lib/court-filters';
import { formatDistance } from '@/lib/geo';
import { haptics } from '@/lib/haptics';
import { cn } from '@/lib/utils';

/** "Kapalı", "Açık" ya da "Açık ve kapalı". */
export function settingLabel(
  court: Pick<RankedCourt, 'has_indoor' | 'has_outdoor'>,
  t: TFunction,
): string {
  if (court.has_indoor && court.has_outdoor) return t('courts.indoorOutdoor');
  return court.has_indoor ? t('courts.indoor') : t('courts.outdoor');
}

export function distanceLabel(km: number | null, t: TFunction): string | null {
  if (km === null) return null;
  const { unit, value } = formatDistance(km);
  return t(`courts.distance.${unit}`, { value });
}

/** Zeminler, kort çizgisi gibi ince dikey bir şeritte üst üste. */
export function SurfaceStripe({ court, className }: { court: RankedCourt; className?: string }) {
  return (
    <View className={cn('w-1 overflow-hidden rounded-full', className)}>
      {court.surfaces.map((surface) => (
        <View key={surface} className={cn('flex-1', surfaceColorClass[surface])} />
      ))}
    </View>
  );
}

type CourtRowProps = {
  court: RankedCourt;
  onPress?: () => void;
  divider?: boolean;
};

/** Listedeki kompakt kort satırı. */
export function CourtRow({ court, onPress, divider = true }: CourtRowProps) {
  const { t } = useTranslation();
  const distance = distanceLabel(court.distanceKm, t);
  const details = [
    court.district,
    court.surfaces.map((surface) => t(`surface.${surface}`)).join(', '),
    settingLabel(court, t),
  ].join(' · ');

  const content = (
    <View
      className={cn(
        'min-h-16 flex-row items-stretch gap-3 py-3',
        divider && 'border-b border-line',
      )}
    >
      <SurfaceStripe court={court} />
      <View className="flex-1 justify-center gap-1">
        <View className="flex-row items-center gap-2">
          <Text variant="bodyStrong" numberOfLines={1} className="shrink">
            {court.name}
          </Text>
          {!court.is_verified ? <Badge tone="warning" label={t('courts.pending')} /> : null}
        </View>
        <Text variant="caption" numberOfLines={2}>
          {details}
        </Text>
      </View>
      {distance ? (
        <Text variant="numeric" className="self-center">
          {distance}
        </Text>
      ) : null}
    </View>
  );

  if (!onPress) return content;

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        haptics.tap();
        onPress();
      }}
      className="active:opacity-60"
    >
      {content}
    </Pressable>
  );
}
