import { router, useLocalSearchParams } from 'expo-router';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { REPORT_DETAILS_MAX, REPORT_REASONS, ReportError, type ReportReason } from '@/api/safety';
import { Screen } from '@/components/system/screen';
import { ScreenHeader } from '@/components/system/screen-header';
import { Button, Chip, EmptyState, Input, Text } from '@/components/ui';
import { useBlockUser, useReport } from '@/hooks/use-safety';
import { haptics } from '@/lib/haptics';

type Params = {
  /**
   * `user`: kişi; `coach`: hoca ilanı (`id` hocanın kimliği); `message` ve `review`: mesaj ya da
   * yorum (o zaman `userId` yazarıdır).
   */
  type: 'user' | 'coach' | 'message' | 'review';
  id: string;
  name: string;
  userId?: string;
};

const ABOUT = {
  user: 'report.aboutUser',
  coach: 'report.aboutCoach',
  message: 'report.aboutMessage',
  review: 'report.aboutReview',
} as const;

/** Şikâyet: neden, açıklama ("Diğer" için zorunlu), isteğe bağlı "Ayrıca engelle". */
export default function ReportScreen() {
  const { t } = useTranslation();
  const params = useLocalSearchParams<Params>();
  const report = useReport();
  const block = useBlockUser();
  const [reason, setReason] = React.useState<ReportReason | null>(null);
  const [details, setDetails] = React.useState('');
  const [alsoBlock, setAlsoBlock] = React.useState(false);
  const [problem, setProblem] = React.useState<'reasonRequired' | 'detailsRequired' | null>(null);

  const offender = params.type === 'user' || params.type === 'coach' ? params.id : params.userId;
  const header = <ScreenHeader title={t('report.title')} onBack={() => router.back()} />;

  if (report.isSuccess) {
    return (
      <Screen header={header}>
        <EmptyState
          title={t('report.done.title')}
          description={t('report.done.description')}
          action={{ label: t('report.done.action'), onPress: () => router.back() }}
        />
      </Screen>
    );
  }

  const submit = () => {
    if (!reason) return setProblem('reasonRequired');
    if (reason === 'other' && details.trim().length < 5) return setProblem('detailsRequired');
    setProblem(null);
    report.mutate(
      { targetType: params.type, targetId: params.id, reason, details },
      {
        onSuccess: () => {
          haptics.success();
          // Engel isteğe bağlı; başarısız olsa da şikâyet gitti.
          if (alsoBlock && offender) block.mutate(offender);
        },
      },
    );
  };

  const failure =
    problem !== null
      ? t(`report.errors.${problem}`)
      : report.error instanceof ReportError
        ? t(`report.errors.${report.error.reason}`)
        : report.error
          ? t('report.errors.unknown')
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
            variant="danger"
            size="lg"
            label={t('report.submit')}
            loading={report.isPending}
            onPress={submit}
          />
        </>
      }
    >
      <Text variant="subheading">
        {t(ABOUT[params.type] ?? 'report.aboutUser', { name: params.name })}
      </Text>

      <View className="gap-2">
        <Text variant="label">{t('report.reason')}</Text>
        <View className="flex-row flex-wrap gap-2">
          {REPORT_REASONS.map((item) => (
            <Chip
              key={item}
              label={t(`report.reasons.${item}`)}
              selected={reason === item}
              onPress={() => setReason(item)}
            />
          ))}
        </View>
      </View>

      <Input
        label={reason === 'other' ? t('report.detailsRequired') : t('report.details')}
        placeholder={t('report.detailsPlaceholder')}
        value={details}
        onChangeText={setDetails}
        multiline
        maxLength={REPORT_DETAILS_MAX}
        className="h-28 py-3"
        textAlignVertical="top"
      />

      {offender ? (
        <View className="items-start">
          <Chip
            label={t('report.alsoBlock')}
            selected={alsoBlock}
            onPress={() => setAlsoBlock((value) => !value)}
          />
        </View>
      ) : null}
    </Screen>
  );
}
