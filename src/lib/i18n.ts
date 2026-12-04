import { createInstance } from 'i18next';
import { initReactI18next } from 'react-i18next';

import tr from '@/i18n/tr.json';
import { APP_NAME } from '@/lib/constants';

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
  // `{{appName}}` her metinde kendiliğinden dolar (ek: "{{appName}}'de"; ad değişirse ekleri kontrol et).
  interpolation: { escapeValue: false, defaultVariables: { appName: APP_NAME } },
});

export default i18n;
