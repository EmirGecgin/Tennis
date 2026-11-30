import '../global.css';

import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as React from 'react';

import { AppProviders } from '@/components/system/app-providers';
import '@/lib/i18n';
import { initSentry, Sentry } from '@/lib/sentry';
import { appFonts } from '@/theme/fonts';

initSentry();
void SplashScreen.preventAutoHideAsync();

export { ErrorBoundary } from 'expo-router';

function RootLayout() {
  const [fontsLoaded, fontError] = useFonts(appFonts);
  // Font yüklenemezse uygulama sistem fontuyla açılmaya devam eder.
  const ready = fontsLoaded || fontError !== null;

  React.useEffect(() => {
    if (fontError) Sentry.captureException(fontError);
    if (ready) SplashScreen.hide();
  }, [ready, fontError]);

  if (!ready) return null;

  return (
    <AppProviders>
      <StatusBar style="auto" />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Protected guard={__DEV__}>
          <Stack.Screen name="dev/catalog" />
        </Stack.Protected>
      </Stack>
    </AppProviders>
  );
}

export default Sentry.wrap(RootLayout);
