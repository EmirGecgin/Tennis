import { router, useLocalSearchParams } from 'expo-router';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { Linking, Platform, View } from 'react-native';

import { AdminGone, Field } from '@/components/admin/admin-query';
import { ConfirmSheet } from '@/components/admin/confirm-sheet';
import { Screen } from '@/components/system/screen';
import { ScreenHeader } from '@/components/system/screen-header';
import { Button, Card, Text, type SheetRef } from '@/components/ui';
import { usePendingCourts, useReviewCourt } from '@/hooks/use-admin';
import { formatDateTime } from '@/lib/admin';
import { directionsUrl, displayHost, formatPhone } from '@/lib/directions';

/** Kort önerisi: bilgiler ve konum; onay listeye ekler, ret siler. */
export default function AdminCourtScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const courts = usePendingCourts();
  const court = courts.data?.find((row) => row.court_id === id);
  const review = useReviewCourt();
  const approveSheet = React.useRef<SheetRef>(null);
  const rejectSheet = React.useRef<SheetRef>(null);

  const submit = (approve: boolean) => {
    if (!court) return;
    review.mutate(
      { courtId: court.court_id, approve },
      {
        onSuccess: () => {
          approveSheet.current?.dismiss();
          rejectSheet.current?.dismiss();
          router.back();
        },
      },
    );
  };

  const header = <ScreenHeader title={t('admin.sections.courts')} onBack={() => router.back()} />;

  if (!court) {
    return (
      <Screen header={header}>
        <AdminGone loading={courts.isPending} onRetry={() => void courts.refetch()} />
      </Screen>
    );
  }

  const failed = review.isError ? t('admin.actionError') : null;
  const settings = [
    court.has_indoor ? t('admin.courts.indoor') : null,
    court.has_outdoor ? t('admin.courts.outdoor') : null,
    court.court_count ? t('admin.courts.courtCount', { count: court.court_count }) : null,
  ].filter(Boolean);

  return (
    <Screen scroll header={header}>
      <View className="gap-1">
        <Text variant="heading">{court.name}</Text>
        <Text variant="caption">
          {t('admin.courts.submittedBy', { name: court.submitter_name ?? t('admin.unknownUser') })}
          {' · '}
          {formatDateTime(court.created_at, t)}
        </Text>
      </View>

      <Card className="gap-3">
        <Field label={t('admin.courts.address')}>
          <Text selectable>{[court.address, court.district].filter(Boolean).join(', ')}</Text>
        </Field>
        <Field label={t('admin.courts.surfaces')}>
          <Text>
            {[...court.surfaces.map((surface) => t(`surface.${surface}`)), ...settings].join(' · ')}
          </Text>
        </Field>
        {court.phone ? (
          <Field label={t('admin.courts.phone')}>
            <Text selectable>{formatPhone(court.phone)}</Text>
          </Field>
        ) : null}
        {court.website ? (
          <Field label={t('admin.courts.website')}>
            <Text selectable>{displayHost(court.website)}</Text>
          </Field>
        ) : null}
        {court.submission_note ? (
          <Field label={t('admin.courts.note')}>
            <Text selectable>{court.submission_note}</Text>
          </Field>
        ) : null}
        <Field label={t('admin.courts.location')}>
          <Text selectable>
            {court.lat.toFixed(5)}, {court.lng.toFixed(5)}
          </Text>
        </Field>
        <Button
          variant="outline"
          size="sm"
          label={t('admin.courts.openMap')}
          onPress={() =>
            void Linking.openURL(
              directionsUrl({ name: court.name, lat: court.lat, lng: court.lng }, Platform.OS),
            )
          }
        />
      </Card>

      <View className="gap-2">
        <Button
          size="lg"
          label={t('admin.courts.approve')}
          onPress={() => {
            review.reset();
            approveSheet.current?.present();
          }}
        />
        <Button
          variant="ghostDanger"
          label={t('admin.courts.reject')}
          onPress={() => {
            review.reset();
            rejectSheet.current?.present();
          }}
        />
      </View>

      <ConfirmSheet
        ref={approveSheet}
        title={t('admin.courts.approve')}
        body={t('admin.courts.approveBody')}
        confirmLabel={t('admin.courts.approve')}
        loading={review.isPending}
        error={failed}
        onConfirm={() => submit(true)}
      />
      <ConfirmSheet
        ref={rejectSheet}
        title={t('admin.courts.reject')}
        body={t('admin.courts.rejectBody')}
        confirmLabel={t('admin.courts.reject')}
        danger
        loading={review.isPending}
        error={failed}
        onConfirm={() => submit(false)}
      />
    </Screen>
  );
}
