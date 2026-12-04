import type { ExpoConfig } from 'expo/config';

import identity from './src/config/app-identity.json';
import tr from './src/i18n/tr.json';
import palette from './src/theme/palette';

// Uygulama adı "Tenisle" (bkz. docs/ROADMAP.md). Tek kaynak: src/config/app-identity.json.
// Bundle ID ve slug bilerek addan bağımsız: mağazaya çıktıktan sonra değiştirilemez.
const BUNDLE_ID = 'com.emirgecgin.tennis';
// `eas init` sonrası verilen proje kimliği buraya yazılır (gizli bir değer değildir).
const EAS_PROJECT_ID = 'ca1fc8b0-a139-458c-affd-537f501a77e0';

const config: ExpoConfig = {
  name: identity.appName,
  slug: 'tennis',
  owner: 'thegecgin',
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
    'expo-web-browser',
    // Skor kartını sistem paylaşım sayfasıyla paylaşmak için (Faz 4).
    'expo-sharing',
    [
      'expo-image-picker',
      // Yalnızca galeri kullanılıyor; kamera ve mikrofon izni istenmez.
      {
        photosPermission: tr.permissions.photos,
        cameraPermission: false,
        microphonePermission: false,
      },
    ],
    [
      'expo-location',
      // Yalnızca uygulama açıkken konum; arka plan konumu ve hareket izni istenmez.
      {
        locationWhenInUsePermission: tr.permissions.location,
        locationAlwaysAndWhenInUsePermission: false,
        locationAlwaysPermission: false,
        motionUsagePermission: false,
        isIosBackgroundLocationEnabled: false,
        isAndroidBackgroundLocationEnabled: false,
        isAndroidForegroundServiceEnabled: false,
      },
    ],
    [
      'react-native-maps',
      // iOS'ta Apple Maps (anahtar gerekmez). Android'de Google Maps anahtarı Android testinden önce
      // EAS ortam değişkeni olarak girilir; yoksa Android'de harita boş görünür.
      { androidGoogleMapsApiKey: process.env.GOOGLE_MAPS_ANDROID_API_KEY },
    ],
    [
      'expo-splash-screen',
      {
        backgroundColor: palette.light.court,
        image: './assets/images/splash-icon.png',
        imageWidth: 96,
      },
    ],
    [
      'expo-notifications',
      // Android bildirim çubuğundaki simge tek renk olmalı (Faz 6A).
      { icon: './assets/images/android-icon-monochrome.png', color: palette.light.court },
    ],
    [
      '@sentry/react-native/expo',
      { organization: process.env.SENTRY_ORG, project: process.env.SENTRY_PROJECT },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: { eas: { projectId: EAS_PROJECT_ID } },
};

export default config;
