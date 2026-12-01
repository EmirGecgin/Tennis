import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  createProfile,
  getProfile,
  removeAvatar,
  updateProfile,
  uploadAvatar,
} from '@/api/profile';
import type { PickedImage } from '@/lib/image';
import type { ProfileInput } from '@/lib/validation/profile';

export const profileKey = (userId: string) => ['profile', userId] as const;

export function useProfile(userId: string | undefined) {
  return useQuery({
    queryKey: profileKey(userId ?? 'anonymous'),
    queryFn: () => getProfile(userId as string),
    enabled: Boolean(userId),
  });
}

type SaveInput = {
  values: ProfileInput;
  /** Yeni seçilen fotoğraf; `null` mevcut fotoğrafı kaldırır, `undefined` dokunmaz. */
  photo?: PickedImage | null;
};

/**
 * Kayıt hata verdiğinde sunucuya bakar: yanıt yolda kaybolmuş ve kayıt aslında yapılmış olabilir.
 * `undefined`: durum öğrenilemedi.
 */
async function storedProfile(userId: string) {
  return getProfile(userId).catch(() => undefined);
}

export function useCreateProfile(userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ values, photo }: SaveInput) => {
      const path = photo ? await uploadAvatar(userId, photo) : null;
      try {
        return await createProfile(userId, values, path);
      } catch (error) {
        const stored = await storedProfile(userId);
        // Fotoğraf yalnızca hiçbir kayıt onu kullanmıyorsa silinir.
        if (path && stored !== undefined && stored?.avatar_url !== path) {
          await removeAvatar(path).catch(() => {});
        }
        // Profil zaten oluşmuşsa kullanıcı onboarding'de takılı kalmasın.
        if (stored) return stored;
        throw error;
      }
    },
    onSuccess: (profile) => queryClient.setQueryData(profileKey(userId), profile),
  });
}

export function useUpdateProfile(userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ values, photo }: SaveInput) => {
      const current = await getProfile(userId);
      if (!current) throw new Error('Profile not found.');
      const previous = current.avatar_url;
      const path = photo ? await uploadAvatar(userId, photo) : photo;
      let profile;
      try {
        profile = await updateProfile(current, values, path);
      } catch (error) {
        const stored = path ? await storedProfile(userId) : undefined;
        if (path && stored !== undefined && stored?.avatar_url !== path) {
          await removeAvatar(path).catch(() => {});
        }
        throw error;
      }
      if (previous && previous !== profile.avatar_url) {
        await removeAvatar(previous).catch(() => {});
      }
      return profile;
    },
    onSuccess: (profile) => queryClient.setQueryData(profileKey(userId), profile),
  });
}
