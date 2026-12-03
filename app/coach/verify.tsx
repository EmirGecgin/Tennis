import { router } from 'expo-router';
import { BadgeCheck, Clock, ShieldAlert } from 'lucide-react-native';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { VerificationError } from '@/api/coaches';
import { Screen } from '@/components/system/screen';
import { ScreenHeader } from '@/components/system/screen-header';
import { Button, Card, EmptyState, Icon, Skeleton, Text } from '@/components/ui';
import { useCoachProfile, useRequestVerification } from '@/hooks/use-coaches';
import { useUser } from '@/hooks/use-session';
import { haptics } from '@/lib/haptics';
import type { CoachProfileRow } from '@/types/domain';

/**
 * Doğrulama talebi. Belge ya da kimlik alınmaz (KVKK): admin hocanın profilinde yazdığı sertifika
 * ve kulüp bilgisine bakar.
 */
export default function CoachVerifyScreen() {
  const { t } = useTranslation();
  const user = useUser();
  const coach = useCoachProfile(user?.id, { fresh: true });

  const header = <ScreenHeader title={t('coachVerify.title')} onBack={() => router.back()} />;

  if (!user) return null;

  if (coach.isError) {
    return (
      <Screen header={header}>
        <EmptyState
          title={t('coachVerify.loadErrorTitle')}
          description={t('profile.loadErrorDescription')}
          action={{ label: t('common.retry'), onPress: () => void coach.refetch() }}
        />
      </Screen>
    );
  }

  if (coach.data === undefined) {
    return (
      <Screen header={header}>
        <View accessible accessibilityLabel={t('common.loading')} className="gap-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-24 w-full" />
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

  return <VerifyContent header={header} userId={user.id} coach={coach.data} />;
}

function VerifyContent({
  header,
  userId,
  coach,
}: {
  header: React.ReactNode;
  userId: string;
  coach: CoachProfileRow;
}) {
  const { t } = useTranslation();
  const request = useRequestVerification(userId);
  const status = coach.verification_status;
  const canRequest = status === 'none' || status === 'rejected';

  const submit = async () => {
    try {
      await request.mutateAsync();
      haptics.success();
    } catch {
      // Hata altta gösterilir (request.error).
    }
  };

  const reason =
    request.error instanceof VerificationError
      ? request.error.reason
      : request.error
        ? 'unknown'
        : null;

  return (
    <Screen
      scroll
      header={header}
      footer={
        canRequest ? (
          <>
            {reason ? (
              <Text variant="caption" accessibilityLiveRegion="polite" className="text-danger">
                {t(`coachVerify.errors.${reason}`)}
              </Text>
            ) : null}
            <Button
              variant="accent"
              size="lg"
              label={
                status === 'rejected' ? t('coachVerify.requestAgain') : t('coachVerify.request')
              }
              loading={request.isPending}
              onPress={submit}
            />
          </>
        ) : null
      }
    >
      <StatusCard coach={coach} />

      {status === 'verified' ? null : (
        <View className="gap-3">
          <Text variant="heading">{t('coachVerify.howTitle')}</Text>
          <Text>{t('coachVerify.how')}</Text>
          <View className="items-start">
            <Button
              variant="outline"
              label={t('coachVerify.editProfile')}
              onPress={() => router.push('/coach/edit')}
            />
          </View>
        </View>
      )}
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
