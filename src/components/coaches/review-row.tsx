import { Flag } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Avatar, Icon, PressableScale, StarRating, Text } from '@/components/ui';
import { useAvatarUrl } from '@/hooks/use-avatar-url';
import { istanbulDate } from '@/lib/time-slots';
import type { CoachReview } from '@/types/domain';

/** Yorum: yazar, yıldız, ay/yıl, metin. Başkasının yorumunda şikâyet düğmesi. */
export function ReviewRow({ review, onReport }: { review: CoachReview; onReport?: () => void }) {
  const { t } = useTranslation();
  const name = review.author?.full_name ?? t('request.detail.hiddenPerson');
  const avatarUrl = useAvatarUrl(review.author?.avatar_url);
  const months = t('time.monthShort', { returnObjects: true }) as string[];
  const { year, month } = istanbulDate(review.created_at);

  return (
    <View className="gap-2 border-b border-line py-4">
      <View className="flex-row items-center gap-3">
        <Avatar name={name} uri={avatarUrl} size="sm" />
        <View className="flex-1">
          <Text variant="bodyStrong" numberOfLines={1}>
            {name}
          </Text>
          <View className="flex-row items-center gap-2">
            <StarRating
              value={review.rating}
              size={12}
              accessibilityLabel={t('coachDetail.reviewRatingA11y', { rating: review.rating })}
            />
            <Text variant="caption">{`${months[month] ?? ''} ${year}`}</Text>
          </View>
        </View>
        {onReport ? (
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={t('coachDetail.reportReview', { name })}
            onPress={onReport}
            className="h-11 w-11 items-center justify-center"
          >
            <Icon as={Flag} size={18} className="text-text-muted" />
          </PressableScale>
        ) : null}
      </View>
      {review.comment ? <Text>{review.comment}</Text> : null}
    </View>
  );
}
