import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { BadgeCheck, Clock, ShieldAlert } from 'lucide-react-native';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { VerificationError, type CoachDoc } from '@/api/coaches';
import { Screen } from '@/components/system/screen';
import { ScreenHeader } from '@/components/system/screen-header';
import { Button, Card, EmptyState, Icon, PhotoGrid, Skeleton, Text } from '@/components/ui';
import {
  useCoachDocs,
  useCoachProfile,
  useRemoveCoachDoc,
  useRequestVerification,
  useUploadCoachDoc,
} from '@/hooks/use-coaches';
import { useUser } from '@/hooks/use-session';
import { haptics } from '@/lib/haptics';
import { DOC_LIMIT } from '@/lib/validation/coach';
import type { CoachProfileRow } from '@/types/domain';

export default function CoachVerifyScreen() {
  const { t } = useTranslation();
  const user = useUser();
  const coach = useCoachProfile(user?.id, { fresh: true });
  const docs = useCoachDocs(user?.id);

  const header = <ScreenHeader title={t('coachVerify.title')} onBack={() => router.back()} />;

  if (!user) return null;

  if (coach.isError || docs.isError) {
    return (
      <Screen header={header}>
        <EmptyState
          title={t('coachVerify.loadErrorTitle')}
          description={t('profile.loadErrorDescription')}
          action={{
            label: t('common.retry'),
            onPress: () => {
              void coach.refetch();
              void docs.refetch();
            },
          }}
        />
      </Screen>
    );
  }

  if (coach.data === undefined || docs.data === undefined) {
    return (
      <Screen header={header}>
        <View accessible accessibilityLabel={t('common.loading')} className="gap-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-28 w-full" />
        </View>
      </Screen>
    );
  }

  if (coach.data === null) {
    return (
      <Screen header={header}>
        <EmptyState
          title={t('coachVerify.noProfileTitle')}
          description={t('coachVerify.noProfileDescription')}
          action={{ label: t('coachPanel.create'), onPress: () => router.replace('/coach/edit') }}
        />
      </Screen>
    );
  }

  return <VerifyContent header={header} userId={user.id} coach={coach.data} docs={docs.data} />;
}

function VerifyContent({
  header,
  userId,
  coach,
  docs,
}: {
  header: React.ReactNode;
  userId: string;
  coach: CoachProfileRow;
  docs: CoachDoc[];
}) {
  const { t } = useTranslation();
  const upload = useUploadCoachDoc(userId);
  const remove = useRemoveCoachDoc(userId);
  const request = useRequestVerification(userId);
  const [pickFailed, setPickFailed] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);

  const status = coach.verification_status;
  // İncelenirken belge değişmez; doğrulanınca yeni talep gerekmez.
  const locked = status === 'pending' || status === 'verified';

  const add = async () => {
    setPickFailed(false);
    const remaining = DOC_LIMIT - docs.length;
    if (remaining <= 0) return;
    let assets: ImagePicker.ImagePickerAsset[];
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: remaining,
        quality: 1,
      });
      if (result.canceled) return;
      assets = result.assets.slice(0, remaining);
    } catch {
      setPickFailed(true);
      return;
    }
    setUploading(true);
    try {
      // Tek tek: zayıf bağlantıda yarıda kalırsa yüklenenler kalır, kullanıcı kalanı yeniden seçer.
      for (const asset of assets) {
        await upload.mutateAsync({ uri: asset.uri, width: asset.width, height: asset.height });
      }
    } catch {
      // Hata altta gösterilir (upload.error).
    } finally {
      setUploading(false);
    }
  };

  const submit = async () => {
    try {
      await request.mutateAsync();
      haptics.success();
    } catch {
      // Hata altta gösterilir (request.error).
    }
  };

  const errorReason = (error: unknown) =>
    error instanceof VerificationError ? error.reason : error ? 'unknown' : null;
  const requestError = errorReason(request.error);
  const removeError = errorReason(remove.error);
  const message = pickFailed
    ? t('profileForm.photoError')
    : upload.error
      ? t('coachVerify.errors.upload')
      : removeError
        ? t(`coachVerify.errors.${removeError === 'locked' ? 'locked' : 'remove'}`)
        : requestError
          ? t(`coachVerify.errors.${requestError}`)
          : null;

  const canRequest = !locked && docs.length > 0;

  return (
    <Screen
      scroll
      header={header}
      footer={
        locked ? null : (
          <>
            {message ? (
              <Text variant="caption" accessibilityLiveRegion="polite" className="text-danger">
                {message}
              </Text>
            ) : null}
            <Button
              variant="accent"
              size="lg"
              label={
                status === 'rejected' ? t('coachVerify.requestAgain') : t('coachVerify.request')
              }
              disabled={!canRequest || uploading}
              loading={request.isPending}
              onPress={submit}
            />
          </>
        )
      }
    >
      <StatusCard coach={coach} />

      <View className="gap-3">
        <Text variant="heading">{t('coachVerify.docs')}</Text>
        {locked ? null : <Text>{t('coachVerify.docsHint')}</Text>}
        <PhotoGrid
          photos={docs.map((doc) => ({ key: doc.path, uri: doc.url }))}
          max={DOC_LIMIT}
          readOnly={locked}
          adding={uploading}
          itemLabel={(index) => t('coachVerify.docA11y', { index })}
          onAdd={add}
          onRemove={(index) => {
            const doc = docs[index];
            if (doc) remove.mutate(doc.path);
          }}
        />
        <Text variant="caption">{t('coachVerify.privacy')}</Text>
        {locked && message ? (
          <Text variant="caption" accessibilityLiveRegion="polite" className="text-danger">
            {message}
          </Text>
        ) : null}
      </View>
    </Screen>
  );
}

function StatusCard({ coach }: { coach: CoachProfileRow }) {
  const { t } = useTranslation();

  switch (coach.verification_status) {
    case 'verified':
      return (
        <Card variant="court" className="gap-2 p-5">
          <View className="flex-row items-center gap-2">
            <Icon as={BadgeCheck} size={22} className="text-accent" />
            <Text variant="heading">{t('coachVerify.verifiedTitle')}</Text>
          </View>
          <Text>{t('coachVerify.verifiedDescription')}</Text>
        </Card>
      );
    case 'pending':
      return (
        <Card variant="feature" className="gap-2 p-5">
          <View className="flex-row items-center gap-2">
            <Icon as={Clock} size={22} className="text-text-muted" />
            <Text variant="heading">{t('coachVerify.pendingTitle')}</Text>
          </View>
          <Text>{t('coachVerify.pendingDescription')}</Text>
        </Card>
      );
    case 'rejected':
      return (
        <Card variant="feature" className="gap-2 border-clay p-5">
          <View className="flex-row items-center gap-2">
            <Icon as={ShieldAlert} size={22} className="text-clay" />
            <Text variant="heading">{t('coachVerify.rejectedTitle')}</Text>
          </View>
          {coach.verification_note ? (
            <Text variant="bodyStrong">{coach.verification_note}</Text>
          ) : null}
          <Text>{t('coachVerify.rejectedDescription')}</Text>
        </Card>
      );
    default:
      return (
        <View className="gap-2">
          <Text variant="title">{t('coachVerify.introTitle')}</Text>
          <Text>{t('coachVerify.introDescription')}</Text>
        </View>
      );
  }
}
