import * as React from 'react';
import { AppState } from 'react-native';

import { touchLastActive } from '@/api/profile';

/** Sunucu zaten gün başına yuvarlıyor; istemci en fazla saatte bir dener. */
const INTERVAL_MS = 60 * 60 * 1000;

/** Üye oturumu açıkken, uygulama öne geldiğinde son aktifliği işaretler. */
export function useTouchLastActive(enabled: boolean) {
  const lastTouch = React.useRef(0);

  React.useEffect(() => {
    if (!enabled) return;
    const touch = () => {
      const now = Date.now();
      if (now - lastTouch.current < INTERVAL_MS) return;
      lastTouch.current = now;
      touchLastActive().catch(() => {
        // Bağlantı yoksa bir sonraki açılışta tekrar denenir.
        lastTouch.current = 0;
      });
    };
    touch();
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') touch();
    });
    return () => subscription.remove();
  }, [enabled]);
}
