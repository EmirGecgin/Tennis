import { router } from 'expo-router';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { ConnectionStatus } from '@/components/system/connection-status';
import { Screen } from '@/components/system/screen';
import { Button, CourtLines, Input, Text } from '@/components/ui';
import { useGoogleSignIn, useRequestEmailCode } from '@/hooks/use-auth';
import { authErrorKey } from '@/lib/auth-errors';
import { APP_NAME } from '@/lib/constants';
import { isSupabaseConfigured } from '@/lib/supabase-config';
import { emailSchema } from '@/lib/validation/auth';
import { useThemeColors } from '@/theme';

export default function SignInScreen() {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const requestCode = useRequestEmailCode();
  const google = useGoogleSignIn();
  const [email, setEmail] = React.useState('');
  const [invalid, setInvalid] = React.useState(false);

  const submit = () => {
    if (requestCode.isPending) return;
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) {
      setInvalid(true);
      return;
    }
    requestCode.mutate(parsed.data, {
      onSuccess: () => router.push({ pathname: '/verify', params: { email: parsed.data } }),
    });
  };

  let error: string | undefined;
  if (invalid) error = t('auth.errors.invalidEmail');
  else if (requestCode.error) error = t(`auth.errors.${authErrorKey(requestCode.error)}`);

  return (
    <Screen scroll>
      <View className="h-72 justify-end overflow-hidden rounded-card-lg bg-court p-5">
        <CourtLines
          fit="meet"
          color={colors.onCourt}
          opacity={0.3}
          className="bottom-28 left-5 right-5 top-5"
        />
        <Text variant="hero" className="text-on-court">
          {APP_NAME}
        </Text>
        <Text variant="subheading" className="text-on-court">
          {t('home.tagline')}
        </Text>
      </View>

      <View className="gap-4">
        <Input
          label={t('auth.emailLabel')}
          placeholder={t('auth.emailPlaceholder')}
          value={email}
          onChangeText={(value) => {
            setEmail(value);
            setInvalid(false);
            requestCode.reset();
          }}
          error={error}
          keyboardType="email-address"
          textContentType="emailAddress"
          autoComplete="email"
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="send"
          onSubmitEditing={submit}
        />
        <Button
          variant="accent"
          size="lg"
          label={t('auth.sendCode')}
          loading={requestCode.isPending}
          disabled={!isSupabaseConfigured}
          onPress={submit}
        />
      </View>

      <View className="gap-4">
        <View className="flex-row items-center gap-3">
          <View className="h-px flex-1 bg-line" />
          <Text variant="caption">{t('auth.or')}</Text>
          <View className="h-px flex-1 bg-line" />
        </View>
        <Button
          variant="outline"
          size="lg"
          label={t('auth.google')}
          loading={google.isPending}
          disabled={!isSupabaseConfigured || requestCode.isPending}
          onPress={() => google.mutate()}
        />
        {/* Kullanıcı tarayıcıyı kapatırsa hata gösterilmez. */}
        {google.error && google.error.name !== 'SignInCancelled' ? (
          <Text variant="caption" accessibilityLiveRegion="polite" className="text-danger">
            {t('auth.googleError')}
          </Text>
        ) : null}
      </View>

      {isSupabaseConfigured ? null : <ConnectionStatus />}

      <View>
        <Text variant="caption">{t('auth.legalNote')}</Text>
        <View className="-ml-4 flex-row flex-wrap">
          <Button
            variant="ghost"
            size="sm"
            label={t('legal.terms')}
            onPress={() => router.push('/legal/terms')}
          />
          <Button
            variant="ghost"
            size="sm"
            label={t('legal.privacy')}
            onPress={() => router.push('/legal/privacy')}
          />
        </View>
      </View>
    </Screen>
  );
}
