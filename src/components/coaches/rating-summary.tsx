import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { StarRating, Text } from '@/components/ui';
import { formatRating } from '@/lib/format';
import { ratingDistribution } from '@/lib/reviews';

/** Ortalama (tabela rakamı), yıldızlar, yorum sayısı ve 5→1 dağılım çubukları. */
export function RatingSummary({
  average,
  count,
  ratings,
}: {
  average: number;
  count: number;
  ratings: readonly number[];
}) {
  const { t } = useTranslation();
  const rows = ratingDistribution(ratings);
  const max = Math.max(1, ...rows.map((row) => row.count));

  return (
    <View className="flex-row items-center gap-5">
      <View className="items-center gap-1">
        <Text variant="stat">{formatRating(average)}</Text>
        <StarRating
          value={average}
          accessibilityLabel={t('coach.ratingA11y', { rating: formatRating(average), count })}
        />
        <Text variant="caption">{t('coach.reviewCount', { count })}</Text>
      </View>
      <View className="flex-1 gap-1" importantForAccessibility="no-hide-descendants">
        {rows.map((row) => (
          <View key={row.stars} className="flex-row items-center gap-2">
            <Text variant="caption" className="w-3 text-center">
              {row.stars}
            </Text>
            <View className="h-2 flex-1 overflow-hidden rounded-full bg-surface-muted">
              <View
                className="h-2 rounded-full bg-clay"
                style={{ width: `${(row.count / max) * 100}%` }}
              />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}
