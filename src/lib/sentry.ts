import * as Sentry from '@sentry/react-native';

import { env } from '@/lib/env';

/** DSN yoksa Sentry hiç başlatılmaz. Kişisel veri gönderimi kapalıdır (KVKK). */
export function initSentry() {
  if (!env.sentryDsn) return;
  Sentry.init({
    dsn: env.sentryDsn,
    enabled: !__DEV__,
    sendDefaultPii: false,
    tracesSampleRate: 0.2,
  });
}

export { Sentry };
