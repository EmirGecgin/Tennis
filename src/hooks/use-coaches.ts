import * as React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  getCoach,
  getCoachProfile,
  getMyCoachStats,
  listCoaches,
  recordCoachView,
  startCoachConversation,
  removeGalleryPhotos,
  requestCoachVerification,
  saveCoachProfile,
  uploadGalleryPhoto,
} from '@/api/coaches';
import { canReviewCoach, deleteReview, listReviews, saveReview } from '@/api/reviews';
import { conversationsKey } from '@/hooks/use-chat';
import type { PickedImage } from '@/lib/image';
import type { CoachInput } from '@/lib/validation/coach';
import type { ReviewInput } from '@/lib/validation/review';

export const coachProfileKey = (userId: string) => ['coach-profile', userId] as const;
export const coachesKey = (city: string) => ['coaches', city] as const;

/** Hocalar listesi: 2 dakika taze sayılır, ekrana dönünce arkada tazelenir. */
export function useCoaches(city: string | undefined) {
  return useQuery({
    queryKey: coachesKey(city ?? ''),
    queryFn: () => listCoaches(city as string),
    enabled: Boolean(city),
    staleTime: 2 * 60 * 1000,
  });
}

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

export const coachKey = (userId: string) => ['coach', userId] as const;
export const reviewsKey = (coachId: string) => ['reviews', coachId] as const;

/** Hoca detayı (`null`: gizli, engelli ya da yok). */
export function useCoach(userId: string | undefined) {
  return useQuery({
    queryKey: coachKey(userId ?? ''),
    queryFn: () => getCoach(userId as string),
    enabled: Boolean(userId),
    staleTime: 2 * 60 * 1000,
  });
}

export function useReviews(coachId: string | undefined) {
  return useQuery({
    queryKey: reviewsKey(coachId ?? ''),
    queryFn: () => listReviews(coachId as string),
    enabled: Boolean(coachId),
    staleTime: 2 * 60 * 1000,
  });
}

/** Yorum yazma hakkı; sohbette hoca yanıt verince değişebileceği için her açılışta sorulur. */
export function useCanReview(coachId: string | undefined, enabled = true) {
  return useQuery({
    queryKey: ['can-review', coachId ?? ''],
    queryFn: () => canReviewCoach(coachId as string),
    enabled: Boolean(coachId) && enabled,
    refetchOnMount: 'always',
  });
}

/** Yorum yazınca ya da silince yorumlar, hoca puanı ve liste tazelenir. */
function useInvalidateReviews(coachId: string) {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: reviewsKey(coachId) }),
      queryClient.invalidateQueries({ queryKey: coachKey(coachId) }),
      queryClient.invalidateQueries({ queryKey: ['coaches'] }),
    ]);
}

export function useSaveReview(coachId: string) {
  const invalidate = useInvalidateReviews(coachId);
  return useMutation({
    mutationFn: ({ existingId, input }: { existingId: string | null; input: ReviewInput }) =>
      saveReview(coachId, existingId, input),
    onSuccess: invalidate,
  });
}

export function useDeleteReview(coachId: string) {
  const invalidate = useInvalidateReviews(coachId);
  return useMutation({ mutationFn: deleteReview, onSuccess: invalidate });
}

/** Detay açılınca bir kez görüntülenme yazar; hata akışı bozmaz (sayı yalnızca hocaya bilgi). */
export function useRecordCoachView(coachId: string | undefined, enabled: boolean) {
  React.useEffect(() => {
    if (!coachId || !enabled) return;
    recordCoachView(coachId).catch(() => {});
  }, [coachId, enabled]);
}

/** Hocayla sohbeti açar (varsa aynısı); sohbet listesi tazelenir. */
export function useStartCoachConversation(coachId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (trial: boolean) => startCoachConversation(coachId, trial),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: conversationsKey }),
  });
}

/** Hoca paneli sayıları; profil sekmesi her açıldığında tazelenir. */
export function useCoachStats(userId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: ['coach-stats', userId ?? ''],
    queryFn: getMyCoachStats,
    enabled: Boolean(userId) && enabled,
    refetchOnMount: 'always',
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
    onSuccess: (coach) => {
      queryClient.setQueryData(coachProfileKey(userId), coach);
      // Hoca kendi ilanını listede güncel görsün.
      void queryClient.invalidateQueries({ queryKey: ['coaches'] });
    },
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
