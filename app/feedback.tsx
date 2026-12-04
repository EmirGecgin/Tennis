import { router } from 'expo-router';
import * as React from 'react';
import { useTranslation } from 'react-i18next';

import { FEEDBACK_MAX, FEEDBACK_MIN, FeedbackError } from '@/api/support';
import { Screen } from '@/components/system/screen';
import { ScreenHeader } from '@/components/system/screen-header';
import { Button, EmptyState, Input, Text } from '@/components/ui';
import { useSendFeedback } from '@/hooks/use-support';
import { haptics } from '@/lib/haptics';

/** Geri bildirim (Ayarlar ve askı ekranındaki "Bize yaz"); yalnızca admin okur. */
export default function FeedbackScreen() {
  const { t } = useTranslation();
  const send = useSendFeedback();
  const [body, setBody] = React.useState('');
  const [tooShort, setTooShort] = React.useState(false);

  const header = <ScreenHeader title={t('feedback.title')} onBack={() => router.back()} />;

  if (send.isSuccess) {
    return (
      <Screen header={header}>
        <EmptyState
          title={t('feedback.done.title')}
          description={t('feedback.done.description')}
          action={{ label: t('feedback.done.action'), onPress: () => router.back() }}
        />
      </Screen>
    );
  }

  const submit = () => {
    if (body.trim().length < FEEDBACK_MIN) return setTooShort(true);
    setTooShort(false);
    send.mutate(body, { onSuccess: () => haptics.success() });
  };

  const error = tooShort
    ? t('feedback.errors.tooShort')
    : send.error
      ? t(`feedback.errors.${send.error instanceof FeedbackError ? send.error.reason : 'unknown'}`)
      : undefined;

  return (
    <Screen
      scroll
      header={header}
      footer={
        <Button size="lg" label={t('feedback.send')} loading={send.isPending} onPress={submit} />
      }
    >
      <Text>{t('feedback.intro')}</Text>
      <Input
        label={t('feedback.label')}
        placeholder={t('feedback.placeholder')}
        value={body}
        onChangeText={setBody}
        multiline
        maxLength={FEEDBACK_MAX}
        className="h-40 py-3"
        textAlignVertical="top"
        error={error}
      />
    </Screen>
  );
}
