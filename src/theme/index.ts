import { useColorScheme } from 'nativewind';

import palette from './palette';

export type ThemeColors = typeof palette.light;

export function useThemeColors(): ThemeColors {
  const { colorScheme } = useColorScheme();
  return colorScheme === 'dark' ? palette.dark : palette.light;
}

/** Dokunma alanı alt sınırı (pt). */
export const MIN_TOUCH_TARGET = 44;

/** İkonlarda tek çizgi kalınlığı. */
export const ICON_STROKE_WIDTH = 1.75;

export { palette };
