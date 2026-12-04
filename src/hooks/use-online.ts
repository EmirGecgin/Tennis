import { onlineManager } from '@tanstack/react-query';
import * as React from 'react';

/** Uygulamanın gördüğü bağlantı durumu (`subscribeToNetwork` ile beslenir). */
export function useOnline() {
  return React.useSyncExternalStore(
    (onChange) => onlineManager.subscribe(onChange),
    () => onlineManager.isOnline(),
  );
}
