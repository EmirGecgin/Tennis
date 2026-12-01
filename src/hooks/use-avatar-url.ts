import { getAvatarUrl } from '@/api/profile';

/** Profildeki dosya yolunu görüntülenebilir adrese çevirir. */
export function useAvatarUrl(path: string | null | undefined): string | null {
  return getAvatarUrl(path);
}
