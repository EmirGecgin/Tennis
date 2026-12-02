import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { distanceLabel, settingLabel } from '@/components/courts/court-row';
import {
  Badge,
  Card,
  CourtLines,
  PressableScale,
  SurfaceTag,
  surfaceColorClass,
  Text,
} from '@/components/ui';
import type { RankedCourt } from '@/lib/court-filters';
import { cn } from '@/lib/utils';
import { useThemeColors } from '@/theme';

type CourtFeatureCardProps = {
  court: RankedCourt;
  onPress?: () => void;
};

/**
 * Listenin başındaki büyük kart. Fotoğraf gelene kadar üst bant zeminin rengini ve kort
 * çizgilerini taşır: kortu yukarıdan görüyormuş gibi.
 */
export function CourtFeatureCard({ court, onPress }: CourtFeatureCardProps) {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const distance = distanceLabel(court.distanceKm, t);

  const card = (
    <Card variant="feature" padded={false}>
      <View className={cn('h-28', surfaceColorClass[court.primarySurface])}>
        <CourtLines color={colors.onCourt} opacity={0.55} strokeWidth={1.5} />
      </View>
      <View className="gap-3 p-4">
        <View className="flex-row items-start gap-3">
          <View className="flex-1 gap-1">
            {distance ? <Text variant="label">{t('courts.nearest')}</Text> : null}
            <Text variant="heading" numberOfLines={2}>
              {court.name}
            </Text>
            <Text variant="caption">
              {[court.district, settingLabel(court, t)].join(' · ')}
              {court.court_count
                ? ` · ${t('courts.courtCount', { count: court.court_count })}`
                : ''}
            </Text>
          </View>
          {distance ? <Text variant="stat">{distance}</Text> : null}
        </View>
        <View className="flex-row flex-wrap items-center gap-x-4 gap-y-2">
          {court.surfaces.map((item) => (
            <SurfaceTag key={item} surface={item} />
          ))}
          {!court.is_verified ? <Badge tone="warning" label={t('courts.pending')} /> : null}
        </View>
      </View>
    </Card>
  );

  if (!onPress) return card;

  return (
    <PressableScale accessibilityRole="button" onPress={onPress}>
      {card}
    </PressableScale>
  );
}
