import { router, useLocalSearchParams } from 'expo-router';
import { BadgeCheck, MessageCircle } from 'lucide-react-native';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { CoachChatError } from '@/api/coaches';
import { CoachGallery } from '@/components/coaches/coach-gallery';
import { RatingSummary } from '@/components/coaches/rating-summary';
import { ReviewRow } from '@/components/coaches/review-row';
import { UserActions } from '@/components/safety/user-actions';
import { Screen } from '@/components/system/screen';
import { ScreenHeader } from '@/components/system/screen-header';
import { Badge, Button, EmptyState, Skeleton, Text } from '@/components/ui';
import { useAvatarUrl } from '@/hooks/use-avatar-url';
import {
  useCoach,
  useRecordCoachView,
  useReviews,
  useStartCoachConversation,
} from '@/hooks/use-coaches';
import { useUser } from '@/hooks/use-session';
import { isFeatured } from '@/lib/coach-filters';
import { parseCertifications } from '@/lib/coach-form';
import { formatPriceRange } from '@/lib/format';
import { haptics } from '@/lib/haptics';
import type { CoachDetail } from '@/types/domain';

/** İlk açılışta gösterilen yorum sayısı; "Tümünü göster" geri kalanını açar. */
const REVIEWS_PREVIEW = 3;

export default function CoachDetailScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const user = useUser();
  const coach = useCoach(id);
  const own = Boolean(user && id === user.id);

  useRecordCoachView(id, Boolean(coach.data) && !own);

  const header = (
    <ScreenHeader
      onBack={() => router.back()}
      action={
        coach.data && !own ? (
          <UserActions
            userId={coach.data.user_id}
            name={coach.data.profile.full_name}
            reportType="coach"
            onBlocked={() => router.back()}
          />
        ) : undefined
      }
    />
  );

  if (coach.isPending) {
    return (
      <Screen header={header}>
        <View className="gap-4" testID="coach-loading">
          <Skeleton className="-mx-5 -mt-4 h-72" />
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-24" />
        </View>
      </Screen>
    );
  }

  if (coach.isError || !coach.data) {
    return (
      <Screen header={header}>
        {coach.isError ? (
          <EmptyState
            title={t('coachDetail.error.title')}
            description={t('coachDetail.error.description')}
            action={{ label: t('common.retry'), onPress: () => void coach.refetch() }}
          />
        ) : (
          <EmptyState
            title={t('coachDetail.notFound.title')}
            description={t('coachDetail.notFound.description')}
            action={{ label: t('common.back'), variant: 'outline', onPress: () => router.back() }}
          />
        )}
      </Screen>
    );
  }

  return <CoachContent header={header} coach={coach.data} own={own} meId={user?.id} />;
}

function CoachContent({
  header,
  coach,
  own,
  meId,
}: {
  header: React.ReactNode;
  coach: CoachDetail;
  own: boolean;
  meId: string | undefined;
}) {
  const { t } = useTranslation();
  const avatarUrl = useAvatarUrl(coach.profile.avatar_url);
  const reviews = useReviews(coach.user_id);
  const start = useStartCoachConversation(coach.user_id);
  const [allReviews, setAllReviews] = React.useState(false);
  const certifications = parseCertifications(coach.certifications);
  const name = coach.profile.full_name;

  const open = async (trial: boolean) => {
    try {
      const conversationId = await start.mutateAsync(trial);
      if (trial) haptics.success();
      router.push({ pathname: '/chat/[id]', params: { id: conversationId } });
    } catch {
      // Hata altta gösterilir (start.error).
    }
  };

  const chatError =
    start.error instanceof CoachChatError
      ? t(`coachDetail.chatErrors.${start.error.reason}`)
      : start.error
        ? t('coachDetail.chatErrors.unknown')
        : null;

  const reviewList = reviews.data ?? [];
  const myReview = reviewList.find((review) => review.author_id === meId);
  const shown = allReviews ? reviewList : reviewList.slice(0, REVIEWS_PREVIEW);

  const footer = own ? (
    <>
      <Text variant="caption" className="text-center">
        {t('coachDetail.ownNote')}
      </Text>
      <Button
        variant="outline"
        size="lg"
        label={t('coachDetail.editOwn')}
        onPress={() => router.push('/coach/edit')}
      />
    </>
  ) : (
    <>
      <Text variant="caption" className="text-center">
        {t('coachDetail.paymentNote')}
      </Text>
      {chatError ? (
        <Text variant="caption" accessibilityLiveRegion="polite" className="text-danger">
          {chatError}
        </Text>
      ) : null}
      <View className="flex-row gap-3">
        <Button
          variant="outline"
          size="lg"
          icon={MessageCircle}
          accessibilityLabel={t('coachDetail.message')}
          label={t('coachDetail.message')}
          disabled={start.isPending}
          onPress={() => void open(false)}
        />
        <Button
          variant="accent"
          size="lg"
          containerClassName="flex-1"
          label={t('coachDetail.trial')}
          loading={start.isPending && start.variables === true}
          disabled={start.isPending}
          onPress={() => void open(true)}
        />
      </View>
    </>
  );

  return (
    <Screen scroll header={header} footer={footer}>
      <View className="-mx-5 -mt-4">
        <CoachGallery name={name} gallery={coach.gallery} fallbackUrl={avatarUrl} />
      </View>

      <View className="gap-2">
        {coach.verification_status === 'verified' || isFeatured(coach) ? (
          <View className="flex-row gap-2">
            {isFeatured(coach) ? <Badge tone="accent" label={t('coach.featured')} /> : null}
            {coach.verification_status === 'verified' ? (
              <Badge tone="court" icon={BadgeCheck} label={t('coach.verified')} />
            ) : null}
          </View>
        ) : null}
        <Text variant="title">{name}</Text>
        <Text variant="subheading">{coach.headline}</Text>
      </View>

      <View className="flex-row items-end gap-2 border-y border-line py-4">
        <Text variant="stat">{formatPriceRange(coach.price_min, coach.price_max)}</Text>
        <Text variant="label" className="pb-1.5">
          {t('coach.perLesson')}
        </Text>
      </View>

      <View className="gap-2">
        <Text variant="heading">{t('coachDetail.districts')}</Text>
        <Text>{coach.districts.join(', ')}</Text>
      </View>

      <View className="gap-2">
        <Text variant="heading">{t('coachDetail.about')}</Text>
        <Text>{coach.description}</Text>
      </View>

      {certifications.length > 0 ? (
        <View className="gap-2">
          <Text variant="heading">{t('coachDetail.certifications')}</Text>
          {certifications.map((cert, index) => (
            <View key={`${cert.name}-${index}`} className="gap-0.5">
              <Text variant="bodyStrong">{cert.name}</Text>
              {cert.issuer || cert.year ? (
                <Text variant="caption">
                  {[cert.issuer, cert.year].filter(Boolean).join(' · ')}
                </Text>
              ) : null}
            </View>
          ))}
        </View>
      ) : null}

      <View className="gap-3">
        <View className="flex-row items-center justify-between gap-3">
          <Text variant="heading">{t('coachDetail.reviews')}</Text>
          {!own && reviews.isSuccess ? (
            <Button
              size="sm"
              variant="outline"
              label={myReview ? t('coachDetail.editReview') : t('coachDetail.writeReview')}
              onPress={() =>
                router.push({ pathname: '/coach/review', params: { coach: coach.user_id } })
              }
            />
          ) : null}
        </View>
        {reviews.isPending ? (
          <Skeleton className="h-24" />
        ) : reviewList.length === 0 ? (
          <Text className="text-text-muted">{t('coachDetail.noReviews')}</Text>
        ) : (
          <View>
            <RatingSummary
              average={coach.rating_avg}
              count={coach.rating_count}
              ratings={reviewList.map((review) => review.rating)}
            />
            {shown.map((review) => (
              <ReviewRow
                key={review.id}
                review={review}
                onReport={
                  // Hoca da kendi ilanındaki yorumu şikâyet edebilir; kendi yorumunu değil.
                  review.author && review.author_id !== meId
                    ? () =>
                        router.push({
                          pathname: '/report',
                          params: {
                            type: 'review',
                            id: review.id,
                            userId: review.author_id,
                            name: review.author!.full_name,
                          },
                        })
                    : undefined
                }
              />
            ))}
            {!allReviews && reviewList.length > REVIEWS_PREVIEW ? (
              <Button
                variant="ghost"
                label={t('coachDetail.showAllReviews', { count: reviewList.length })}
                onPress={() => setAllReviews(true)}
              />
            ) : null}
          </View>
        )}
      </View>
    </Screen>
  );
}
