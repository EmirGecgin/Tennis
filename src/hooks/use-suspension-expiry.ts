import * as React from 'react';

import { isSuspended } from '@/lib/suspension';

/** Bir saatten uzun beklenmez; `setTimeout` çok uzak süreleri de taşıyamaz. */
const MAX_WAIT_MS = 60 * 60 * 1000;

/**
 * Askı bitince giriş durumunun yeniden hesaplanması için çizimi tazeler ve profili yeniden okur.
 * Bitiş değeri değişmediği için yalnızca profili okumak ekranı değiştirmez.
 */
/** `onExpire` kararlı olmalı (ör. sorgunun `refetch`'i). */
export function useSuspensionExpiry(until: string | null | undefined, onExpire: () => unknown) {
  const [tick, rerender] = React.useReducer((n: number) => n + 1, 0);

  React.useEffect(() => {
    if (!until || !isSuspended(until)) return;
    const wait = Math.min(Date.parse(until) - Date.now() + 1000, MAX_WAIT_MS);
    const timer = setTimeout(() => {
      rerender();
      onExpire();
    }, wait);
    return () => clearTimeout(timer);
    // `tick`: bir saatlik bekleme bittiğinde askı sürüyorsa yeniden kurulur.
  }, [until, onExpire, tick]);
}
