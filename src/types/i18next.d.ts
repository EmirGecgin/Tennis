import 'i18next';

import type { defaultNS, resources } from '@/lib/i18n';

// Çeviri anahtarları derleme zamanında doğrulanır.
declare module 'i18next' {
  interface CustomTypeOptions {
    defaultNS: typeof defaultNS;
    resources: (typeof resources)['tr'];
  }
}
