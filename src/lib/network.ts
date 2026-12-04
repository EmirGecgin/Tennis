import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';
import { onlineManager } from '@tanstack/react-query';

/**
 * Bağlantı var mı? `isInternetReachable` ilk anda `null` gelir (henüz bilinmiyor);
 * yalnızca açıkça `false` olduğunda çevrimdışı sayılır, yoksa açılışta şerit yanıp söner.
 */
export function isOnline(state: Pick<NetInfoState, 'isConnected' | 'isInternetReachable'>) {
  return state.isConnected !== false && state.isInternetReachable !== false;
}

/**
 * TanStack Query'nin çevrimiçi bilgisini NetInfo'ya bağlar: bağlantı yokken sorgular
 * beklemeye alınır, bağlantı gelince kaldığı yerden devam eder ve bayat veri tazelenir.
 */
export function subscribeToNetwork() {
  onlineManager.setEventListener((setOnline) =>
    NetInfo.addEventListener((state) => setOnline(isOnline(state))),
  );
  return () => onlineManager.setEventListener(() => undefined);
}
