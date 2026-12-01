import { Redirect, router, useLocalSearchParams } from 'expo-router';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Screen } from '@/components/system/screen';
import { ScreenHeader } from '@/components/system/screen-header';
import { Button, CodeInput, Text } from '@/components/ui';
import { useRequestEmailCode, useVerifyEmailCode } from '@/hooks/use-auth';
import { useCountdown } from '@/hooks/use-countdown';
import { authErrorKey } from '@/lib/auth-errors';
import { haptics } from '@/lib/haptics';
import { CODE_LENGTH, codeSchema, emailSchema } from '@/lib/validation/auth';

/** Supabase aynı adrese en erken bu süre sonunda yeni kod gönderir. */
const RESEND_SECONDS = 60;

export default function VerifyScreen() {
  const params = useLocalSearchParams<{ email: string }>();
  const parsed = emailSchema.safeParse(params.email);
  if (!parsed.success) return <Redirect href="/sign-in" />;
  return <VerifyForm email={parsed.data} />;
}

function VerifyForm({ email }: { email: string }) {
  const { t } = useTranslation();
  const verify = useVerifyEmailCode();
  const resend = useRequestEmailCode();
  const countdown = useCountdown(RESEND_SECONDS);
  const [code, setCode] = React.useState('');
  // Doğrulandıktan sonra profil yüklenip ekran değişene kadar yükleniyor görünür.
  const busy = verify.isPending || verify.isSuccess;

  const submit = (value: string) => {
    if (busy || !codeSchema.safeParse(value).success) return;
    verify.mutate(
      { email, code: value },
      // Yanlış kodda haneler boşalır, hata mesajı yeni kod yazılana kadar kalır.
      { onSuccess: () => haptics.success(), onError: () => setCode('') },
    );
  };

  const change = (value: string) => {
    if (busy) return;
    setCode(value);
    if (verify.error) verify.reset();
    if (value.length === CODE_LENGTH) submit(value);
  };

  const error = verify.error ?? resend.error;

  return (
    <Screen scroll header={<ScreenHeader onBack={() => router.back()} />}>
      <View className="gap-2">
        <Text variant="title">{t('auth.codeTitle')}</Text>
        <Text className="text-text-muted">{t('auth.codeSent', { email })}</Text>
      </View>

      <CodeInput
        accessibilityLabel={t('auth.codeLabel')}
        length={CODE_LENGTH}
        value={code}
        onChange={change}
        busy={busy}
        error={error ? t(`auth.errors.${authErrorKey(error)}`) : undefined}
        autoFocus
      />

      <View className="gap-2">
        <Button
          variant="accent"
          size="lg"
          label={t('auth.verify')}
          loading={busy}
          disabled={code.length < CODE_LENGTH}
          onPress={() => submit(code)}
        />
        <Button
          variant="ghost"
          label={
            countdown.remaining > 0
              ? t('auth.resendIn', { seconds: countdown.remaining })
              : t('auth.resend')
          }
          loading={resend.isPending}
          disabled={countdown.remaining > 0 || busy}
          onPress={() => {
            setCode('');
            verify.reset();
            resend.mutate(email, { onSuccess: countdown.restart });
          }}
        />
        {resend.isSuccess && !error ? (
          <Text variant="caption" accessibilityLiveRegion="polite">
            {t('auth.resent')}
          </Text>
        ) : null}
        <Button
          variant="ghost"
          label={t('auth.changeEmail')}
          disabled={busy}
          onPress={() => router.back()}
        />
      </View>
    </Screen>
  );
}
