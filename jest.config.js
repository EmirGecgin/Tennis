/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  // Reanimated ve Worklets'in testte JS sürümlerinin çözülmesini sağlar.
  resolver: 'react-native-reanimated/jest/resolver.js',
  // ESM/JSX olarak dağıtılan paketler dönüştürülmeli.
  transformIgnorePatterns: [
    'node_modules/(?!(?:.*/)?(?:(jest-)?react-native|@react-native(-community)?|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|@sentry/.*|@rn-primitives/.*|@gorhom/.*|nativewind|react-native-css-interop|lucide-react-native|standard-navigation)(?:[/-]|$))',
  ],
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    // Jest ESM girişini yükleyemiyor; CommonJS derlemesi kullanılır.
    '^lucide-react-native$':
      '<rootDir>/node_modules/lucide-react-native/dist/cjs/lucide-react-native.js',
  },
};
