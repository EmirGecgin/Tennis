import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  DOC_URL_SECONDS,
  getCoachProfile,
  listCoachDocs,
  removeCoachDoc,
  removeGalleryPhotos,
  requestCoachVerification,
  saveCoachProfile,
  uploadCoachDoc,
  uploadGalleryPhoto,
} from '@/api/coaches';
import type { PickedImage } from '@/lib/image';
import type { CoachInput } from '@/lib/validation/coach';

export const coachProfileKey = (userId: string) => ['coach-profile', userId] as const;

/**
 * Kullanıcının kendi hoca profili (`null`: henüz açılmadı). `fresh`: ekran her açıldığında
 * sunucudan tazelenir (doğrulama durumu admin tarafından değişebilir).
 */
export function useCoachProfile(userId: string | undefined, { fresh = false } = {}) {
  return useQuery({
    queryKey: coachProfileKey(userId ?? 'anonymous'),
    queryFn: () => getCoachProfile(userId as string),
    enabled: Boolean(userId),
    ...(fresh ? { refetchOnMount: 'always' as const } : {}),
  });
}

/** Galeri sırası: kayıtlı fotoğraf yolu ya da kayıtta yüklenecek yeni fotoğraf. */
export type GalleryItem =
  { kind: 'stored'; key: string; path: string } | { kind: 'new'; key: string; image: PickedImage };

type SaveInput = { values: CoachInput; gallery: GalleryItem[] };

export function useSaveCoachProfile(userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ values, gallery }: SaveInput) => {
      const current = await getCoachProfile(userId);
      const uploaded: string[] = [];
      let saved;
      try {
        const paths: string[] = [];
        // Sıra korunur; yüklemeler tek tek (zayıf bağlantıda hepsi birden düşmesin).
        for (const item of gallery) {
          if (item.kind === 'stored') {
            paths.push(item.path);
          } else {
            const path = await uploadGalleryPhoto(userId, item.image);
            uploaded.push(path);
            paths.push(path);
          }
        }
        saved = await saveCoachProfile(userId, current !== null, values, paths);
      } catch (error) {
        // Yanıt yolda kaybolmuş olabilir: yalnızca hiçbir kaydın kullanmadığı yeni dosyalar silinir.
        const stored = uploaded.length
          ? await getCoachProfile(userId).catch(() => undefined)
          : null;
        if (stored !== undefined) {
          const orphans = uploaded.filter((path) => !stored?.gallery.includes(path));
          await removeGalleryPhotos(orphans).catch(() => {});
        }
        throw error;
      }
      const dropped = (current?.gallery ?? []).filter((path) => !saved.gallery.includes(path));
      await removeGalleryPhotos(dropped).catch(() => {});
      return saved;
    },
    onSuccess: (coach) => queryClient.setQueryData(coachProfileKey(userId), coach),
  });
}

export const coachDocsKey = (userId: string) => ['coach-docs', userId] as const;

/** Doğrulama belgeleri; adresler 60 sn geçerli olduğu için sık tazelenir. */
export function useCoachDocs(userId: string | undefined) {
  return useQuery({
    queryKey: coachDocsKey(userId ?? 'anonymous'),
    queryFn: () => listCoachDocs(userId as string),
    enabled: Boolean(userId),
    staleTime: (DOC_URL_SECONDS - 15) * 1000,
    refetchInterval: (DOC_URL_SECONDS - 15) * 1000,
  });
}

export function useUploadCoachDoc(userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (image: PickedImage) => uploadCoachDoc(userId, image),
    onSettled: () => queryClient.invalidateQueries({ queryKey: coachDocsKey(userId) }),
  });
}

export function useRemoveCoachDoc(userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (path: string) => removeCoachDoc(path),
    onSettled: () => queryClient.invalidateQueries({ queryKey: coachDocsKey(userId) }),
  });
}

export function useRequestVerification(userId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: requestCoachVerification,
    // Başarısızlıkta da tazelenir: durum başka bir cihazda değişmiş olabilir.
    onSettled: () => queryClient.invalidateQueries({ queryKey: coachProfileKey(userId) }),
  });
}
