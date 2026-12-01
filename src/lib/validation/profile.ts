import { z } from 'zod';

import { availabilitySchema } from '@/lib/availability';

export const NAME_MIN = 2;
export const NAME_MAX = 60;
export const BIO_MAX = 280;

export const SELF_LEVELS = ['beginner', 'intermediate', 'advanced', 'pro'] as const;
/** Kullanıcının seçebildiği roller; `admin` yalnızca sunucuda verilir. */
export const SELECTABLE_ROLES = ['player', 'coach'] as const;

/**
 * Onboarding ve profil düzenleme formu. Kurallar veritabanı kısıtlarıyla aynıdır;
 * hata metinleri `profileForm.errors.*` anahtarlarıdır.
 */
export const profileFormSchema = z
  .object({
    fullName: z.string().trim().min(NAME_MIN, 'nameShort').max(NAME_MAX, 'nameLong'),
    bio: z.string().trim().max(BIO_MAX, 'bioLong'),
    // Şehir-ilçe çiftinin geçerliliği veritabanında denetlenir (`districts` tablosu).
    city: z.string().min(1, 'districtRequired'),
    district: z.string('districtRequired').min(1, 'districtRequired'),
    selfLevel: z.enum(SELF_LEVELS, 'levelRequired'),
    playsSingles: z.boolean(),
    playsDoubles: z.boolean(),
    availability: availabilitySchema,
    role: z.enum(SELECTABLE_ROLES, 'roleRequired'),
  })
  .refine((value) => value.playsSingles || value.playsDoubles, {
    message: 'playRequired',
    path: ['playsSingles'],
    // Diğer alanlar henüz boşken de (onboarding'in ara adımları) denetlensin.
    when: () => true,
  });

export type ProfileFormValues = z.input<typeof profileFormSchema>;
export type ProfileInput = z.output<typeof profileFormSchema>;

export const PROFILE_ERROR_KEYS = [
  'nameShort',
  'nameLong',
  'bioLong',
  'districtRequired',
  'levelRequired',
  'playRequired',
  'roleRequired',
] as const;

export type ProfileErrorKey = (typeof PROFILE_ERROR_KEYS)[number];

export function profileErrorKey(message: string | undefined): ProfileErrorKey | undefined {
  return PROFILE_ERROR_KEYS.find((key) => key === message);
}
