import * as Location from 'expo-location';
import * as React from 'react';
import { Linking } from 'react-native';

import type { Coordinates } from '@/lib/geo';

/**
 * - `unknown`: henüz bakılmadı
 * - `undetermined`: hiç sorulmadı
 * - `blocked`: reddedildi ve sistem tekrar sormaya izin vermiyor (ayarlardan açılır)
 */
export type LocationPermission = 'unknown' | 'undetermined' | 'granted' | 'denied' | 'blocked';

export type LocationProblem = 'servicesOff' | 'unavailable';

type LocationState = {
  permission: LocationPermission;
  coords: Coordinates | null;
  locating: boolean;
  problem: LocationProblem | null;
};

/** Son bilinen konum 5 dakikadan eskiyse yeniden alınır. */
const LAST_KNOWN_MAX_AGE_MS = 5 * 60 * 1000;

function toPermission(response: Location.LocationPermissionResponse): LocationPermission {
  if (response.granted) return 'granted';
  if (response.status === Location.PermissionStatus.UNDETERMINED) return 'undetermined';
  return response.canAskAgain ? 'denied' : 'blocked';
}

async function readPosition(): Promise<Coordinates> {
  const last = await Location.getLastKnownPositionAsync({ maxAge: LAST_KNOWN_MAX_AGE_MS });
  const position =
    last ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
  return { latitude: position.coords.latitude, longitude: position.coords.longitude };
}

/**
 * Yalnızca uygulama açıkken konum. Açılışta izin istenmez: daha önce verilmişse konum sessizce
 * okunur, verilmemişse `request()` (ör. "Bana yakın") çağrılınca sorulur.
 */
export function useLocation() {
  const [state, setState] = React.useState<LocationState>({
    permission: 'unknown',
    coords: null,
    locating: false,
    problem: null,
  });

  const locate = React.useCallback(async (): Promise<Coordinates | null> => {
    setState((current) => ({ ...current, locating: true, problem: null }));
    try {
      if (!(await Location.hasServicesEnabledAsync())) {
        setState((current) => ({ ...current, locating: false, problem: 'servicesOff' }));
        return null;
      }
      const coords = await readPosition();
      setState((current) => ({ ...current, coords, locating: false }));
      return coords;
    } catch {
      setState((current) => ({ ...current, locating: false, problem: 'unavailable' }));
      return null;
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    Location.getForegroundPermissionsAsync()
      .then((response) => {
        if (!active) return;
        const permission = toPermission(response);
        setState((current) => ({ ...current, permission }));
        if (permission === 'granted') void locate();
      })
      .catch(() => {
        if (active) setState((current) => ({ ...current, permission: 'undetermined' }));
      });
    return () => {
      active = false;
    };
  }, [locate]);

  /** İzin yoksa sorar, varsa konumu tazeler. İzin alınamazsa `null`. */
  const request = React.useCallback(async (): Promise<Coordinates | null> => {
    let permission = state.permission;
    if (permission !== 'granted' && permission !== 'blocked') {
      permission = toPermission(await Location.requestForegroundPermissionsAsync());
      setState((current) => ({ ...current, permission }));
    }
    if (permission !== 'granted') return null;
    return locate();
  }, [locate, state.permission]);

  const openSettings = React.useCallback(() => {
    void Linking.openSettings();
  }, []);

  return { ...state, request, openSettings };
}
