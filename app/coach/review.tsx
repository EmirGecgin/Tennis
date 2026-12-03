import { router, useLocalSearchParams } from 'expo-router';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ReviewError } from '@/api/reviews';
import { Screen } from '@/components/system/screen';
import { ScreenHeader } from '@/components/system/screen-header';
import {
  Button,
  EmptyState,
  Input,
  Sheet,
  Skeleton,
  StarInput,
  Text,
  type SheetRef,
} from '@/components/ui';
import {
  useCanReview,
  useCoach,
  useDeleteReview,
  useReviews,
  useSaveReview,
  useStartCoachConversation,
} from '@/hooks/use-coaches';
import { useUser } from '@/hooks/use-session';
import { haptics } from '@/lib/haptics';
import { parseReviewForm, REVIEW_COMMENT_MAX, type ReviewFormError } from '@/lib/validation/review';
import type { CoachReview } from '@/types/domain';

/**
 * Yorum yaz ya da düzenle (kişi başı tek). Kural sunucuda: hocayla yazışmış ve hocanın yanıt
 * vermiş olması gerekir; karşılanmıyorsa neden yazamadığını söyler.
 */
export default function ReviewScreen() {
  const { t } = useTranslation();
  const { coach: coachId } = useLocalSearchParams<{ coach: string }>();
  const user = useUser();
  const own = Boolean(user && coachId === user.id);
  const coach = useCoach(coachId);
  const reviews = useReviews(coachId);
  const canReview = useCanReview(coachId, !own);

  const mine = reviews.data?.find((review) => review.author_id === user?.id) ?? null;
  const header = (
    <ScreenHeader
      title={mine ? t('review.editTitle') : t('review.title')}
      onBack={() => router.back()}
    />
  );

  if (coach.isPending || reviews.isPending || (!own && canReview.isPending)) {
    return (
      <Screen header={header}>
        <View className="gap-4" testID="review-loading">
          <Skeleton className="h-12 w-2/3" />
          <Skeleton className="h-32" />
        </View>
      </Screen>
    );
  }

  if (coach.isError || reviews.isError || canReview.isError) {
    return (
      <Screen header={header}>
        <EmptyState
          title={t('review.loadError')}
          description={t('profile.loadErrorDescription')}
          action={{
            label: t('common.retry'),
            onPress: () => {
              void coach.refetch();
              void reviews.refetch();
              void canReview.refetch();
            },
          }}
        />
      </Screen>
    );
  }

  if (!coach.data || own) {
    return (
      <Screen header={header}>
        <EmptyState
          title={own ? t('review.ownTitle') : t('coachDetail.notFound.title')}
          description={own ? t('review.ownDescription') : t('coachDetail.notFound.description')}
          action={{ label: t('common.back'), variant: 'outline', onPress: () => router.back() }}
        />
      </Screen>
    );
  }

  // Yazılmış yorum kural değişse de düzenlenebilir (sunucu da izin verir).
  if (!mine && !canReview.data) {
    return <NotAllowed header={header} coachId={coach.data.user_id} />;
  }

  return (
    <ReviewForm
      key={mine?.id ?? 'new'}
      header={header}
      coachId={coach.data.user_id}
      coachName={coach.data.profile.full_name}
      mine={mine}
    />
  );
}

function NotAllowed({ header, coachId }: { header: React.ReactNode; coachId: string }) {
  const { t } = useTranslation();
  const start = useStartCoachConversation(coachId);

  return (
    <Screen header={header}>
      <EmptyState
        title={t('review.notAllowedTitle')}
        description={t('review.notAllowedDescription')}
        action={{
          label: t('coachDetail.message'),
          onPress: async () => {
            const id = await start.mutateAsync(false).catch(() => null);
            if (id) router.replace({ pathname: '/chat/[id]', params: { id } });
          },
        }}
      />
      {start.isError ? (
        <Text variant="caption" accessibilityLiveRegion="polite" className="text-danger">
          {t('coachDetail.chatErrors.unknown')}
        </Text>
      ) : null}
    </Screen>
  );
}

function ReviewForm({
  header,
  coachId,
  coachName,
  mine,
}: {
  header: React.ReactNode;
  coachId: string;
  coachName: string;
  mine: CoachReview | null;
}) {
  const { t } = useTranslation();
  const save = useSaveReview(coachId);
  const remove = useDeleteReview(coachId);
  const confirm = React.useRef<SheetRef>(null);
  const [rating, setRating] = React.useState(mine?.rating ?? 0);
  const [comment, setComment] = React.useState(mine?.comment ?? '');
  const [problem, setProblem] = React.useState<ReviewFormError | null>(null);

  const submit = async () => {
    const parsed = parseReviewForm({ rating, comment });
    if (!parsed.ok) return setProblem(parsed.error);
    setProblem(null);
    try {
      await save.mutateAsync({ existingId: mine?.id ?? null, input: parsed.input });
      haptics.success();
      router.back();
    } catch {
      // Hata altta gösterilir (save.error).
    }
  };

  const failure = problem
    ? t(`review.errors.${problem}`)
    : save.error instanceof ReviewError
      ? t(`review.errors.${save.error.reason}`)
      : save.error
        ? t('review.errors.unknown')
        : null;

  return (
    <Screen
      scroll
      header={header}
      footer={
        <>
          {failure ? (
            <Text variant="caption" accessibilityLiveRegion="polite" className="text-danger">
              {failure}
            </Text>
          ) : null}
          <Button
            size="lg"
            label={mine ? t('review.update') : t('review.submit')}
            loading={save.isPending}
            onPress={() => void submit()}
          />
          {mine ? (
            <Button
              variant="ghostDanger"
              label={t('review.delete')}
              onPress={() => {
                remove.reset();
                confirm.current?.present();
              }}
            />
          ) : null}
        </>
      }
    >
      <Text variant="subheading">{t('review.about', { name: coachName })}</Text>

      <View className="gap-2">
        <Text variant="label">{t('review.rating')}</Text>
        <StarInput
          value={rating}
          onChange={(value) => {
            setRating(value);
            if (problem === 'ratingRequired') setProblem(null);
          }}
        />
      </View>

      <Input
        label={t('review.comment')}
        placeholder={t('review.commentPlaceholder')}
        value={comment}
        onChangeText={setComment}
        hint={t('profileForm.bioCount', { count: comment.length, max: REVIEW_COMMENT_MAX })}
        multiline
        textAlignVertical="top"
        maxLength={REVIEW_COMMENT_MAX + 20}
        className="h-40 py-3"
      />
      <Text variant="caption">{t('review.publicNote')}</Text>

      <Sheet ref={confirm} title={t('review.deleteConfirm.title')}>
        <Text className="text-text-muted">{t('review.deleteConfirm.description')}</Text>
        {remove.isError ? (
          <Text variant="caption" accessibilityLiveRegion="polite" className="text-danger">
            {t('review.errors.unknown')}
          </Text>
        ) : null}
        <View className="gap-2">
          <Button
            variant="danger"
            label={t('review.deleteConfirm.confirm')}
            loading={remove.isPending}
            onPress={async () => {
              const done = await remove.mutateAsync(mine!.id).then(
                () => true,
                () => false,
              );
              if (!done) return;
              haptics.success();
              confirm.current?.dismiss();
              router.back();
            }}
          />
          <Button
            variant="ghost"
            label={t('common.cancel')}
            onPress={() => confirm.current?.dismiss()}
          />
        </View>
      </Sheet>
    </Screen>
  );
}
