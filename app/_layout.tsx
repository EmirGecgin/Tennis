import '../global.css';

import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as React from 'react';

import { AppProviders } from '@/components/system/app-providers';
import { ProfileLoadError } from '@/components/system/profile-load-error';
import { useUpdateRequired } from '@/hooks/use-app-config';
import { useSignOut } from '@/hooks/use-auth';
import { useProfile } from '@/hooks/use-profile';
import { useNotificationsRealtime } from '@/hooks/use-notifications';
import { usePushNotifications } from '@/hooks/use-push';
import { useSession } from '@/hooks/use-session';
import { useSuspensionExpiry } from '@/hooks/use-suspension-expiry';
import { useTouchLastActive } from '@/hooks/use-touch-last-active';
import '@/lib/i18n';
import { entryState } from '@/lib/entry-state';
import { initSentry, Sentry } from '@/lib/sentry';
import { appFonts } from '@/theme/fonts';

initSentry();
void SplashScreen.preventAutoHideAsync();

export { ErrorBoundary } from 'expo-router';

/** Oturum ve profil durumuna göre hangi ekran grubunun açık olduğunu belirler. */
function RootNavigator({ fontsReady }: { fontsReady: boolean }) {
  const session = useSession();
  const user = session.status === 'ready' ? session.user : null;
  const profile = useProfile(user?.id);
  const signOut = useSignOut();
  const updateRequired = useUpdateRequired();
  const entry = entryState({
    sessionReady: session.status === 'ready',
    signedIn: Boolean(user),
    profile: profile.data,
    profileFailed: profile.isError,
  });
  // Eski sürüm her şeyin önüne geçer; giriş yapmamış kişi de güncellemeye yönlenir.
  const state = updateRequired ? 'update' : entry;

  useSuspensionExpiry(profile.data?.suspended_until, profile.refetch);
  useTouchLastActive(state === 'member');
  usePushNotifications(state === 'member' && user ? user.id : null);
  useNotificationsRealtime(state === 'member' && user ? user.id : null);

  // Açılış ekranı yalnızca ilk karar verilene kadar kalır.
  const ready = fontsReady && (updateRequired || state !== 'loading');
  React.useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);

  // Profil beklenirken giriş ekranları açık kalır; kod ekranı yükleniyor gösterir.
  const showAuth =
    state !== 'onboarding' && state !== 'member' && state !== 'suspended' && state !== 'update';

  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={state === 'update'}>
          <Stack.Screen name="(update)" options={{ gestureEnabled: false }} />
        </Stack.Protected>
        <Stack.Protected guard={showAuth}>
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
        <Stack.Protected guard={state === 'onboarding'}>
          <Stack.Screen name="(onboarding)" />
        </Stack.Protected>
        {/* Askıdaki üye yalnızca askı ekranını ve "Bize yaz"ı görür (karar 5). */}
        <Stack.Protected guard={state === 'suspended'}>
          <Stack.Screen name="(suspended)" />
        </Stack.Protected>
        <Stack.Protected guard={state === 'member' || state === 'suspended'}>
          <Stack.Screen name="feedback" />
        </Stack.Protected>
        <Stack.Protected guard={state === 'member'}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="profile/edit" />
          <Stack.Screen name="settings" />
          <Stack.Screen name="court/[id]" />
          <Stack.Screen name="court/suggest" />
          <Stack.Screen name="player/[id]" />
          <Stack.Screen name="request/new" />
          <Stack.Screen name="request/[id]" />
          <Stack.Screen name="chat/[id]" />
          <Stack.Screen name="match/[id]/index" />
          <Stack.Screen name="match/[id]/score" />
          <Stack.Screen name="match/[id]/share" />
          <Stack.Screen name="report" />
          <Stack.Screen name="blocked" />
          <Stack.Screen name="notifications" />
          <Stack.Screen name="notification-settings" />
          <Stack.Screen name="coach/[id]" />
          <Stack.Screen name="coach/edit" />
          <Stack.Screen name="coach/review" />
          <Stack.Screen name="coach/verify" />
        </Stack.Protected>
        {/* Yönetim yalnızca admin'e açık; asıl koruma sunucuda (`assert_admin`). */}
        <Stack.Protected guard={state === 'member' && profile.data?.role === 'admin'}>
          <Stack.Screen name="admin/index" />
          <Stack.Screen name="admin/reports" />
          <Stack.Screen name="admin/report/[id]" />
          <Stack.Screen name="admin/coaches" />
          <Stack.Screen name="admin/coach/[id]" />
          <Stack.Screen name="admin/courts" />
          <Stack.Screen name="admin/court/[id]" />
          <Stack.Screen name="admin/disputes" />
          <Stack.Screen name="admin/dispute/[id]" />
          <Stack.Screen name="admin/users" />
          <Stack.Screen name="admin/user/[id]" />
          <Stack.Screen name="admin/feedback" />
        </Stack.Protected>
        <Stack.Screen name="auth/callback" />
        <Stack.Screen name="legal/privacy" />
        <Stack.Screen name="legal/terms" />
        <Stack.Protected guard={__DEV__}>
          <Stack.Screen name="dev/catalog" />
        </Stack.Protected>
      </Stack>
      {entry === 'error' && !updateRequired ? (
        <ProfileLoadError onRetry={() => profile.refetch()} onSignOut={() => signOut.mutate()} />
      ) : null}
    </>
  );
}

function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(appFonts);
  // Font yüklenemezse uygulama sistem fontuyla açılmaya devam eder.
  const fontsReady = fontsLoaded || fontError !== null;

  React.useEffect(() => {
    if (fontError) Sentry.captureException(fontError);
  }, [fontError]);

  if (!fontsReady) return null;

  return (
    <AppProviders>
      <StatusBar style="auto" />
      <RootNavigator fontsReady={fontsReady} />
    </AppProviders>
  );
}

export default Sentry.wrap(RootLayout);
