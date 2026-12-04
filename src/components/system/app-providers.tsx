import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { PortalHost } from '@rn-primitives/portal';
import { QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import { useColorScheme } from 'nativewind';
import * as React from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { PushPromptProvider } from '@/components/push/push-prompt';
import { OfflineBanner } from '@/components/system/offline-banner';
import { SessionProvider } from '@/hooks/use-session';
import { subscribeToNetwork } from '@/lib/network';
import { queryClient, subscribeToAppFocus } from '@/lib/query-client';
import { useThemeColors } from '@/theme';

/** Uygulama genelindeki sağlayıcılar. */
export function AppProviders({ children }: { children: React.ReactNode }) {
  const { colorScheme } = useColorScheme();
  const colors = useThemeColors();
  const base = colorScheme === 'dark' ? DarkTheme : DefaultTheme;

  React.useEffect(subscribeToAppFocus, []);
  React.useEffect(subscribeToNetwork, []);

  const navigationTheme = {
    ...base,
    colors: {
      ...base.colors,
      primary: colors.primary,
      background: colors.background,
      card: colors.surface,
      text: colors.text,
      border: colors.line,
      notification: colors.clay,
    },
  };

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <SessionProvider>
            <ThemeProvider value={navigationTheme}>
              <BottomSheetModalProvider>
                <PushPromptProvider>{children}</PushPromptProvider>
                <PortalHost />
                <OfflineBanner />
              </BottomSheetModalProvider>
            </ThemeProvider>
          </SessionProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
