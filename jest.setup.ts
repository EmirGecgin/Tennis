import 'react-native-gesture-handler/jestSetup';
import '@/lib/i18n';

// Worklets'in resmî test taklidi (babel `jest.mock`u import'lardan önceye taşır).
jest.mock('react-native-worklets', () => jest.requireActual('react-native-worklets/src/mock'));
