/**
 * Anahtarlar tailwind.config.js içindeki fontFamily adlarıyla birebir aynı olmalı.
 * Dosyalar `scripts/patch-fonts.mjs` ile üretilir: ligatür kapalı ("fi" Türkçede "fı" görünmesin).
 */
export const appFonts = {
  BarlowCondensed_600SemiBold: require('../../assets/fonts/BarlowCondensed_600SemiBold.ttf'),
  BarlowCondensed_700Bold: require('../../assets/fonts/BarlowCondensed_700Bold.ttf'),
  BarlowCondensed_800ExtraBold: require('../../assets/fonts/BarlowCondensed_800ExtraBold.ttf'),
  PlusJakartaSans_400Regular: require('../../assets/fonts/PlusJakartaSans_400Regular.ttf'),
  PlusJakartaSans_500Medium: require('../../assets/fonts/PlusJakartaSans_500Medium.ttf'),
  PlusJakartaSans_600SemiBold: require('../../assets/fonts/PlusJakartaSans_600SemiBold.ttf'),
};
