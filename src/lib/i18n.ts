import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import tr from '@/i18n/tr.json';

export const defaultNS = 'translation';
export const resources = { tr: { translation: tr } } as const;

// Şimdilik tek dil: Türkçe. İngilizce eklenince cihaz dili expo-localization ile seçilecek.
// Kaynaklar paketle geldiği için başlatma senkron.
const i18n = createInstance();

i18n.use(initReactI18next).init({
  resources,
  lng: 'tr',
  fallbackLng: 'tr',
  defaultNS,
  initAsync: false,
  interpolation: { escapeValue: false },
});

export default i18n;
