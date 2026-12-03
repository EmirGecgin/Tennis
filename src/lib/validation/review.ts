import { z } from 'zod';

export const REVIEW_COMMENT_MAX = 500;

/** Yorum formu; kurallar `reviews` tablosunun kısıtlarıyla aynı. Metin isteğe bağlı. */
export const reviewFormSchema = z.object({
  rating: z.number().int().min(1, 'ratingRequired').max(5, 'ratingRequired'),
  comment: z.string().trim().max(REVIEW_COMMENT_MAX, 'commentLong'),
});

export type ReviewFormValues = z.input<typeof reviewFormSchema>;

export type ReviewInput = { rating: number; comment: string | null };

export type ReviewFormError = 'ratingRequired' | 'commentLong';

/** Geçerliyse kayda çevirir, değilse ilk hatanın anahtarını döner. */
export function parseReviewForm(
  values: ReviewFormValues,
): { ok: true; input: ReviewInput } | { ok: false; error: ReviewFormError } {
  const result = reviewFormSchema.safeParse(values);
  if (!result.success) {
    return {
      ok: false,
      error: (result.error.issues[0]?.message ?? 'ratingRequired') as ReviewFormError,
    };
  }
  return {
    ok: true,
    input: { rating: result.data.rating, comment: result.data.comment || null },
  };
}
