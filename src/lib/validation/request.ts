import { z } from 'zod';

import { SELF_LEVELS } from '@/lib/validation/profile';

export const REQUEST_TYPES = ['singles', 'doubles_fourth', 'practice'] as const;
export const REQUEST_MESSAGE_MAX = 280;
export const MAX_PROPOSED_TIMES = 3;

/**
 * Teklif formu. Hedef kişi yoksa açık ilandır. Kurallar `match_requests` kısıtlarıyla
 * aynıdır; hata metinleri `request.errors.*` anahtarlarıdır.
 */
export const requestSchema = z
  .object({
    toUser: z.string().nullable(),
    type: z.enum(REQUEST_TYPES),
    // Saklanacak UTC zamanları; gelecekte olup olmadıkları gönderirken de denetlenir.
    times: z.array(z.string()).min(1, 'timeRequired').max(MAX_PROPOSED_TIMES, 'tooManyTimes'),
    courtId: z.string().nullable(),
    message: z.string().trim().max(REQUEST_MESSAGE_MAX, 'messageLong'),
    levels: z.array(z.enum(SELF_LEVELS)),
    city: z.string().min(1),
    district: z.string().nullable(),
  })
  .refine((value) => value.times.every((time) => Date.parse(time) > Date.now()), {
    message: 'timePassed',
    path: ['times'],
    when: () => true,
  });

export type RequestValues = z.input<typeof requestSchema>;
export type RequestInput = z.output<typeof requestSchema>;

export const REQUEST_ERROR_KEYS = [
  'timeRequired',
  'tooManyTimes',
  'timePassed',
  'messageLong',
] as const;

export type RequestErrorKey = (typeof REQUEST_ERROR_KEYS)[number];

export function requestErrorKey(message: string | undefined): RequestErrorKey | undefined {
  return REQUEST_ERROR_KEYS.find((key) => key === message);
}

/** Seçilen seviyelerden açık ilanın aralığı (seçilmemişse sınır yok). */
export function levelRange(levels: readonly (typeof SELF_LEVELS)[number][]) {
  const picked = SELF_LEVELS.filter((level) => levels.includes(level));
  return { min: picked[0] ?? null, max: picked[picked.length - 1] ?? null };
}
