import Constants from 'expo-constants';

import { useQuery } from '@tanstack/react-query';

import { getAppConfig } from '@/api/app-config';
import { isOlderVersion } from '@/lib/version';

export const APP_VERSION = Constants.expoConfig?.version ?? null;

export function useAppConfig() {
  return useQuery({ queryKey: ['app-config'], queryFn: getAppConfig, staleTime: 60 * 60 * 1000 });
}

/** Ayar okunamazsa uygulama açık kalır; sürüm kontrolü kimseyi yanlışlıkla kilitlemez. */
export function useUpdateRequired() {
  const config = useAppConfig();
  return isOlderVersion(APP_VERSION, config.data?.minSupportedVersion);
}
