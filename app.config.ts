import type { ExpoConfig } from 'expo/config';

import identity from './src/config/app-identity.json';
import palette from './src/theme/palette';

// Uygulama adı geçici (bkz. docs/ROADMAP.md). Tek kaynak: src/config/app-identity.json.
// Bundle ID ve slug bilerek addan bağımsız: mağazaya çıktıktan sonra değiştirilemez.
const BUNDLE_ID = 'com.emirgecgin.tennis';
// `eas init` sonrası verilen proje kimliği buraya yazılır (gizli bir değer değildir).
const EAS_PROJECT_ID: string | undefined = undefined;

const config: ExpoConfig = {
  name: identity.appName,
  slug: 'tennis',
  scheme: 'tennisapp',
  version: '0.1.0',
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  userInterfaceStyle: 'automatic',
  ios: {
    bundleIdentifier: BUNDLE_ID,
    supportsTablet: false,
  },
  android: {
    package: BUNDLE_ID,
    adaptiveIcon: {
      backgroundColor: palette.light.court,
      foregroundImage: './assets/images/android-icon-foreground.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },
  web: {
    bundler: 'metro',
    output: 'single',
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    'expo-router',
    'expo-status-bar',
    'expo-font',
    'expo-image',
    'expo-localization',
    [
      'expo-splash-screen',
      {
        backgroundColor: palette.light.court,
        image: './assets/images/splash-icon.png',
        imageWidth: 96,
      },
    ],
    [
      '@sentry/react-native/expo',
      { organization: process.env.SENTRY_ORG, project: process.env.SENTRY_PROJECT },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: EAS_PROJECT_ID ? { eas: { projectId: EAS_PROJECT_ID } } : {},
};

export default config;
