import { z } from 'zod';

export const HEADLINE_MIN = 10;
export const HEADLINE_MAX = 80;
export const DESCRIPTION_MIN = 40;
export const DESCRIPTION_MAX = 1500;
/** Saatlik (60 dk) ders ücreti, TL (Faz 5 karar 2). */
export const PRICE_MIN = 100;
export const PRICE_MAX = 20000;
export const COACH_DISTRICTS_MAX = 10;
export const CERTIFICATIONS_MAX = 10;
export const CERT_NAME_MIN = 2;
export const CERT_TEXT_MAX = 80;
export const CERT_YEAR_MIN = 1950;
export const GALLERY_MAX = 6;
/** Doğrulama talebinde en fazla belge (sunucudaki `coach_doc_limit()` ile aynı). */
export const DOC_LIMIT = 5;

/** "1.200", "1200 TL" → 1200; rakam yoksa `null`. */
export function parsePrice(input: string): number | null {
  const digits = input.replace(/\D/g, '');
  if (digits === '' || digits.length > 6) return null;
  return Number(digits);
}

const priceField = z
  .string()
  .refine((value) => parsePrice(value) !== null, 'priceRequired')
  .refine((value) => {
    const price = parsePrice(value);
    return price === null || (price >= PRICE_MIN && price <= PRICE_MAX);
  }, 'priceRange');

const certificationSchema = z.object({
  name: z.string().trim().min(CERT_NAME_MIN, 'certNameShort').max(CERT_TEXT_MAX, 'certNameLong'),
  issuer: z.string().trim().max(CERT_TEXT_MAX, 'certIssuerLong'),
  year: z
    .string()
    .trim()
    .refine((value) => {
      if (value === '') return true;
      if (!/^\d{4}$/.test(value)) return false;
      const year = Number(value);
      return year >= CERT_YEAR_MIN && year <= new Date().getFullYear();
    }, 'certYearInvalid'),
});

/**
 * Hoca profili formu. Kurallar `coach_profiles` tablosunun kısıtlarıyla aynıdır; hata metinleri
 * `coachForm.errors.*` anahtarlarıdır. Galeri formun dışında tutulur (fotoğraflar kayıtta yüklenir).
 */
export const coachFormSchema = z
  .object({
    headline: z
      .string()
      .trim()
      .min(HEADLINE_MIN, 'headlineShort')
      .max(HEADLINE_MAX, 'headlineLong'),
    description: z
      .string()
      .trim()
      .min(DESCRIPTION_MIN, 'descriptionShort')
      .max(DESCRIPTION_MAX, 'descriptionLong'),
    priceMin: priceField,
    // Boşsa tek fiyat: üst sınır alt sınıra eşit sayılır.
    priceMax: z.string().refine((value) => {
      if (value.trim() === '') return true;
      const price = parsePrice(value);
      return price !== null && price >= PRICE_MIN && price <= PRICE_MAX;
    }, 'priceRange'),
    districts: z
      .array(z.string())
      .min(1, 'districtsRequired')
      .max(COACH_DISTRICTS_MAX, 'districtsTooMany'),
    certifications: z.array(certificationSchema).max(CERTIFICATIONS_MAX, 'certsTooMany'),
    isListed: z.boolean(),
  })
  .refine(
    (value) => {
      const min = parsePrice(value.priceMin);
      const max = value.priceMax.trim() === '' ? min : parsePrice(value.priceMax);
      return min === null || max === null || min <= max;
    },
    { message: 'priceOrder', path: ['priceMax'] },
  );

export type CoachFormValues = z.input<typeof coachFormSchema>;

export type CoachCertification = { name: string; issuer?: string; year?: number };

/** Veritabanına yazılacak hâl. */
export type CoachInput = {
  headline: string;
  description: string;
  priceMin: number;
  priceMax: number;
  districts: string[];
  certifications: CoachCertification[];
  isListed: boolean;
};

/** Geçerli form değerlerini kayda çevirir (önce `coachFormSchema` ile doğrulanmış olmalı). */
export function toCoachInput(values: CoachFormValues): CoachInput {
  const parsed = coachFormSchema.parse(values);
  const priceMin = parsePrice(parsed.priceMin) as number;
  const priceMax =
    parsed.priceMax.trim() === '' ? priceMin : (parsePrice(parsed.priceMax) as number);
  return {
    headline: parsed.headline,
    description: parsed.description,
    priceMin,
    priceMax,
    districts: [...new Set(parsed.districts)],
    certifications: parsed.certifications.map((cert) => ({
      name: cert.name,
      ...(cert.issuer ? { issuer: cert.issuer } : {}),
      ...(cert.year ? { year: Number(cert.year) } : {}),
    })),
    isListed: parsed.isListed,
  };
}

export const COACH_ERROR_KEYS = [
  'headlineShort',
  'headlineLong',
  'descriptionShort',
  'descriptionLong',
  'priceRequired',
  'priceRange',
  'priceOrder',
  'districtsRequired',
  'districtsTooMany',
  'certsTooMany',
  'certNameShort',
  'certNameLong',
  'certIssuerLong',
  'certYearInvalid',
] as const;

export type CoachErrorKey = (typeof COACH_ERROR_KEYS)[number];

export function coachErrorKey(message: string | undefined): CoachErrorKey | undefined {
  return COACH_ERROR_KEYS.find((key) => key === message);
}
