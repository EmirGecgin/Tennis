const plugin = require('tailwindcss/plugin');

const palette = require('./src/theme/palette');

const toKebab = (name) => name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

const toChannels = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(' ');

const cssVariables = (colors) =>
  Object.fromEntries(
    Object.entries(colors).map(([name, hex]) => [`--color-${toKebab(name)}`, toChannels(hex)]),
  );

const themeColors = Object.fromEntries(
  Object.keys(palette.light).map((name) => [
    toKebab(name),
    `rgb(var(--color-${toKebab(name)}) / <alpha-value>)`,
  ]),
);

/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: ['./app/**/*.{ts,tsx}', './src/**/*.{ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    // Varsayılan Tailwind paleti bilerek kapalı: yalnızca token renkleri kullanılabilir.
    colors: { transparent: 'transparent', current: 'currentColor', ...themeColors },
    extend: {
      fontFamily: {
        display: ['BarlowCondensed_700Bold'],
        'display-semibold': ['BarlowCondensed_600SemiBold'],
        'display-heavy': ['BarlowCondensed_800ExtraBold'],
        body: ['PlusJakartaSans_400Regular'],
        'body-medium': ['PlusJakartaSans_500Medium'],
        'body-semibold': ['PlusJakartaSans_600SemiBold'],
      },
      borderRadius: {
        'card-lg': '24px',
        card: '16px',
        button: '14px',
      },
    },
  },
  plugins: [
    plugin(({ addBase }) => {
      addBase({
        ':root': cssVariables(palette.light),
        '.dark:root': cssVariables(palette.dark),
      });
    }),
  ],
};
