import { Image } from 'expo-image';
import { BadgeCheck, Star } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Badge } from '@/components/ui/badge';
import { CourtLines } from '@/components/ui/court-lines';
import { Icon } from '@/components/ui/icon';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Text } from '@/components/ui/text';
import { formatPriceRange, formatRating } from '@/lib/format';
import { useThemeColors } from '@/theme';

type CoachCardProps = {
  name: string;
  headline: string;
  districts: readonly string[];
  priceMin: number;
  priceMax?: number;
  ratingAvg: number;
  ratingCount: number;
  photoUrl?: string | null;
  verified?: boolean;
  featured?: boolean;
  onPress?: () => void;
};

/** Fotoğraf büyük ve kenardan kenara; fiyat tabela rakamıyla. */
function CoachCard({
  name,
  headline,
  districts,
  priceMin,
  priceMax,
  ratingAvg,
  ratingCount,
  photoUrl,
  verified = false,
  featured = false,
  onPress,
}: CoachCardProps) {
  const { t } = useTranslation();
  const colors = useThemeColors();

  return (
    <PressableScale
      accessibilityRole={onPress ? 'button' : undefined}
      onPress={onPress}
      disabled={!onPress}
      className="overflow-hidden rounded-card-lg border border-line bg-surface"
    >
      <View className="aspect-[16/10] justify-between bg-court p-3">
        {photoUrl ? (
          <Image
            source={{ uri: photoUrl }}
            contentFit="cover"
            transition={150}
            accessibilityIgnoresInvertColors
            style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
          />
        ) : (
          <CourtLines
            fit="meet"
            color={colors.onCourt}
            opacity={0.26}
            className="bottom-6 left-6 right-6 top-12"
          />
        )}
        <View className="flex-row gap-2">
          {featured ? <Badge tone="accent" label={t('coach.featured')} /> : null}
          {verified ? <Badge tone="court" icon={BadgeCheck} label={t('coach.verified')} /> : null}
        </View>
      </View>
      <View className="gap-1 p-4">
        <View className="flex-row items-start gap-3">
          <Text variant="heading" numberOfLines={1} className="flex-1">
            {name}
          </Text>
          <View className="items-end">
            <Text variant="heading">{formatPriceRange(priceMin, priceMax)}</Text>
            <Text variant="label">{t('coach.perLesson')}</Text>
          </View>
        </View>
        <Text numberOfLines={2}>{headline}</Text>
        <View className="mt-2 flex-row items-center gap-3">
          {ratingCount > 0 ? (
            <View
              accessible
              accessibilityLabel={t('coach.ratingA11y', {
                rating: formatRating(ratingAvg),
                count: ratingCount,
              })}
              className="flex-row items-center gap-1"
            >
              <Icon as={Star} size={14} className="text-clay" />
              <Text variant="numeric" className="text-[16px] leading-[18px]">
                {formatRating(ratingAvg)}
              </Text>
              <Text variant="caption">{t('coach.reviewCount', { count: ratingCount })}</Text>
            </View>
          ) : (
            <Text variant="caption">{t('coach.noReviews')}</Text>
          )}
          <Text variant="caption" numberOfLines={1} className="flex-1 text-right">
            {districts.join(', ')}
          </Text>
        </View>
      </View>
    </PressableScale>
  );
}

export { CoachCard };
export type { CoachCardProps };
