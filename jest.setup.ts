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
