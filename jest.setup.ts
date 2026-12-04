import 'react-native-gesture-handler/jestSetup';
import '@/lib/i18n';

// Worklets'in resmî test taklidi (babel `jest.mock`u import'lardan önceye taşır).
jest.mock('react-native-worklets', () => jest.requireActual('react-native-worklets/src/mock'));

// Harita native bileşen; testte düz View olarak çizilir, prop'lar korunur.
jest.mock('react-native-maps', () => {
  const React = jest.requireActual<typeof import('react')>('react');
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  class MapView extends React.Component<Record<string, unknown>> {
    animateToRegion = jest.fn();
    render() {
      return React.createElement(View, { testID: 'map-view', ...this.props });
    }
  }
  const Marker = (props: Record<string, unknown>) => React.createElement(View, props);
  return { __esModule: true, default: MapView, Marker, PROVIDER_DEFAULT: undefined };
});

// Faz 4 native paketleri: testte görsel çekim ve paylaşım yapılmaz, animasyon çizilmez.
jest.mock('lottie-react-native', () => {
  const { View } = jest.requireActual('react-native');
  return { __esModule: true, default: View };
});
jest.mock('react-native-view-shot', () => ({
  captureRef: jest.fn(async () => 'file:///tmp/score-card.png'),
}));
jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn(async () => true),
  shareAsync: jest.fn(async () => undefined),
}));
// Cihazda saklanan küçük bayraklar (ör. kutlama bir kez gösterilir): resmî bellek içi taklit.
jest.mock('@react-native-async-storage/async-storage', () =>
  jest.requireActual('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

// Bağlantı izleme native paket; testte resmî taklidi (her zaman çevrimiçi).
jest.mock('@react-native-community/netinfo', () =>
  jest.requireActual('@react-native-community/netinfo/jest/netinfo-mock'),
);
