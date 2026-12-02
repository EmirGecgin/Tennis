import { z } from 'zod';

import { COURT_SURFACES } from '@/lib/court-filters';
import type { CourtSurface } from '@/types/domain';

export const COURT_NAME_MIN = 2;
export const COURT_NAME_MAX = 80;
export const COURT_NOTE_MAX = 500;

/**
 * Türkiye telefonunu veritabanı biçimine çevirir: "0212 555 00 00", "212 555 0000",
 * "+90 (212) 555-00-00" → "+902125550000". Çevrilemezse `null`.
 */
export function normalizePhone(input: string): string | null {
  const digits = input.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('90')) return `+${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `+90${digits.slice(1)}`;
  if (digits.length === 10 && !digits.startsWith('0')) return `+90${digits}`;
  return null;
}

/**
 * Adresin başında protokol yoksa `https://` eklenir; `http://` kabul edilmez (veritabanı da
 * reddeder). Geçersizse `null`.
 */
export function normalizeWebsite(input: string): string | null {
  const trimmed = input.trim();
  if (/^http:\/\//i.test(trimmed)) return null;
  const url = /^https:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  if (url.length > 200 || !/^https:\/\/[^\s]+\.[^\s]+$/.test(url)) return null;
  return url;
}

/**
 * "Kort öner" formu. Kurallar `courts` tablosunun kısıtlarıyla aynıdır; hata metinleri
 * `courtSuggest.errors.*` anahtarlarıdır.
 */
export const courtSuggestionSchema = z
  .object({
    name: z.string().trim().min(COURT_NAME_MIN, 'nameShort').max(COURT_NAME_MAX, 'nameLong'),
    city: z.string().min(1, 'districtRequired'),
    district: z.string().min(1, 'districtRequired'),
    // Kullanıcı haritada iğneyi kortun üstüne getirene kadar boş.
    location: z
      .object({ latitude: z.number(), longitude: z.number() })
      .nullable()
      .refine((value) => value !== null, 'locationRequired'),
    surfaces: z
      .array(z.enum(COURT_SURFACES as [CourtSurface, ...CourtSurface[]]))
      .min(1, 'surfaceRequired'),
    hasIndoor: z.boolean(),
    hasOutdoor: z.boolean(),
    phone: z
      .string()
      .trim()
      .refine((value) => value === '' || normalizePhone(value) !== null, 'phoneInvalid'),
    website: z
      .string()
      .trim()
      .refine((value) => value === '' || normalizeWebsite(value) !== null, 'websiteInvalid'),
    note: z.string().trim().max(COURT_NOTE_MAX, 'noteLong'),
  })
  .refine((value) => value.hasIndoor || value.hasOutdoor, {
    message: 'settingRequired',
    path: ['hasOutdoor'],
    when: () => true,
  });

export type CourtSuggestionValues = z.input<typeof courtSuggestionSchema>;
export type CourtSuggestionInput = z.output<typeof courtSuggestionSchema>;

export const COURT_ERROR_KEYS = [
  'nameShort',
  'nameLong',
  'districtRequired',
  'locationRequired',
  'surfaceRequired',
  'settingRequired',
  'phoneInvalid',
  'websiteInvalid',
  'noteLong',
] as const;

export type CourtErrorKey = (typeof COURT_ERROR_KEYS)[number];

export function courtErrorKey(message: string | undefined): CourtErrorKey | undefined {
  return COURT_ERROR_KEYS.find((key) => key === message);
}
