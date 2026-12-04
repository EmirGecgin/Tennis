import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Screen } from '@/components/system/screen';
import { ScreenHeader } from '@/components/system/screen-header';
import { Button, Card, Text } from '@/components/ui';
import { useSignOut } from '@/hooks/use-auth';
import { useProfile } from '@/hooks/use-profile';
import { useUser } from '@/hooks/use-session';
import { useMySuspension } from '@/hooks/use-support';
import { formatDateTime } from '@/lib/admin';
import { isPermanentSuspension } from '@/lib/suspension';

/**
 * Askıdaki üye yalnızca bu ekranı görür (karar 5): neden, bitiş, "Bize yaz" ve çıkış.
 * Süre dolunca uygulama kendiliğinden açılır (`useSuspensionExpiry`, kök yerleşimde).
 */
export default function SuspendedScreen() {
  const { t } = useTranslation();
  const user = useUser();
  const profile = useProfile(user?.id);
  const suspension = useMySuspension(user?.id);
  const signOut = useSignOut();

  const until = suspension.data?.until ?? profile.data?.suspended_until ?? null;

  return (
    <Screen scroll header={<ScreenHeader title={t('suspended.title')} />}>
      <Card className="gap-3">
        {until ? (
          <Text variant="bodyStrong">
            {isPermanentSuspension(until)
              ? t('suspended.permanent')
              : t('suspended.until', { when: formatDateTime(until, t) })}
          </Text>
        ) : null}
        {suspension.data?.reason ? (
          <View className="gap-1">
            <Text variant="label">{t('suspended.reason')}</Text>
            <Text selectable>{suspension.data.reason}</Text>
          </View>
        ) : null}
      </Card>

      <Text>{t('suspended.body')}</Text>

      <View className="gap-2">
        <Button size="lg" label={t('suspended.contact')} onPress={() => router.push('/feedback')} />
        {signOut.error ? (
          <Text variant="caption" accessibilityLiveRegion="polite" className="text-danger">
            {t('settings.signOutError')}
          </Text>
        ) : null}
        <Button
          variant="ghost"
          label={t('suspended.signOut')}
          loading={signOut.isPending}
          onPress={() => signOut.mutate()}
        />
      </View>
    </Screen>
  );
}
