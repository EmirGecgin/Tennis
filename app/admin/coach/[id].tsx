import { router, useLocalSearchParams } from 'expo-router';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { AdminGone, Field } from '@/components/admin/admin-query';
import { ConfirmSheet } from '@/components/admin/confirm-sheet';
import { Screen } from '@/components/system/screen';
import { ScreenHeader } from '@/components/system/screen-header';
import { Avatar, Button, Card, Text, type SheetRef } from '@/components/ui';
import { useAvatarUrl } from '@/hooks/use-avatar-url';
import { usePendingCoaches, useReviewCoach } from '@/hooks/use-admin';
import { formatDateTime, SUSPENSION_REASON_MIN } from '@/lib/admin';
import { parseCertifications } from '@/lib/coach-form';
import { formatPriceRange } from '@/lib/format';

/**
 * Doğrulama talebi: admin sertifika ve kulüp bilgisine bakar (gerekirse kulübü arar).
 * Belge toplanmaz (Faz 5, karar 3).
 */
export default function AdminCoachScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const coaches = usePendingCoaches();
  const coach = coaches.data?.find((row) => row.user_id === id);
  const avatarUrl = useAvatarUrl(coach?.avatar_url ?? null);
  const review = useReviewCoach();
  const approveSheet = React.useRef<SheetRef>(null);
  const rejectSheet = React.useRef<SheetRef>(null);

  const submit = (approve: boolean, note: string) => {
    if (!coach) return;
    review.mutate(
      { coachId: coach.user_id, approve, note },
      {
        onSuccess: () => {
          approveSheet.current?.dismiss();
          rejectSheet.current?.dismiss();
          router.back();
        },
      },
    );
  };

  const header = <ScreenHeader title={t('admin.sections.coaches')} onBack={() => router.back()} />;

  if (!coach) {
    return (
      <Screen header={header}>
        <AdminGone loading={coaches.isPending} onRetry={() => void coaches.refetch()} />
      </Screen>
    );
  }

  const certifications = parseCertifications(coach.certifications);
  const failed = review.isError ? t('admin.actionError') : null;

  return (
    <Screen scroll header={header}>
      <View className="flex-row items-center gap-3">
        <Avatar name={coach.full_name} uri={avatarUrl} size="md" />
        <View className="flex-1 gap-0.5">
          <Text variant="subheading">{coach.full_name}</Text>
          {coach.verification_requested_at ? (
            <Text variant="caption">
              {t('admin.coaches.requested', {
                when: formatDateTime(coach.verification_requested_at, t),
              })}
            </Text>
          ) : null}
        </View>
      </View>

      <Card className="gap-3">
        <Text variant="bodyStrong">{coach.headline}</Text>
        <Text selectable>{coach.description}</Text>
        <Field label={t('admin.coaches.price')}>
          <Text>{formatPriceRange(coach.price_min, coach.price_max)}</Text>
        </Field>
        <Field label={t('admin.coaches.districts')}>
          <Text>{coach.districts.join(', ')}</Text>
        </Field>
        <Field label={t('admin.coaches.certifications')}>
          {certifications.length === 0 ? (
            <Text variant="caption">{t('admin.coaches.noCertifications')}</Text>
          ) : (
            certifications.map((cert, index) => (
              <Text key={`${cert.name}-${index}`} selectable>
                {[cert.name, cert.issuer, cert.year].filter(Boolean).join(' · ')}
              </Text>
            ))
          )}
        </Field>
      </Card>

      <View className="gap-2">
        <Button
          size="lg"
          label={t('admin.coaches.approve')}
          onPress={() => {
            review.reset();
            approveSheet.current?.present();
          }}
        />
        <Button
          variant="outline"
          label={t('admin.coaches.reject')}
          onPress={() => {
            review.reset();
            rejectSheet.current?.present();
          }}
        />
        <Button
          variant="ghost"
          label={t('admin.coaches.viewProfile')}
          onPress={() => router.push({ pathname: '/coach/[id]', params: { id: coach.user_id } })}
        />
      </View>

      <ConfirmSheet
        ref={approveSheet}
        title={t('admin.coaches.approve')}
        body={t('admin.coaches.approveBody')}
        confirmLabel={t('admin.coaches.approve')}
        loading={review.isPending}
        error={failed}
        onConfirm={() => submit(true, '')}
      />
      <ConfirmSheet
        ref={rejectSheet}
        title={t('admin.coaches.reject')}
        body={t('admin.coaches.rejectBody')}
        confirmLabel={t('admin.coaches.reject')}
        danger
        note={{
          label: t('admin.coaches.noteLabel'),
          minLength: SUSPENSION_REASON_MIN,
          requiredMessage: t('admin.coaches.noteRequired'),
        }}
        loading={review.isPending}
        error={failed}
        onConfirm={(note) => submit(false, note)}
      />
    </Screen>
  );
}
