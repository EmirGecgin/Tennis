import type { District } from '@/lib/locations';
import type { CoachCertification, CoachFormValues } from '@/lib/validation/coach';
import type { CoachProfileRow } from '@/types/domain';
import type { Json } from '@/types/database';

/** Veritabanındaki sertifika listesini okur; beklenmeyen biçimdeki öğeler atlanır. */
export function parseCertifications(value: Json): CoachCertification[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return [];
    const { name, issuer, year } = item as Record<string, unknown>;
    if (typeof name !== 'string') return [];
    return [
      {
        name,
        ...(typeof issuer === 'string' && issuer ? { issuer } : {}),
        ...(typeof year === 'number' ? { year } : {}),
      },
    ];
  });
}

/**
 * Hoca formunun başlangıç değerleri. Kayıtlı ilçelerden hocanın şu anki şehrinde olmayanlar
 * düşer (profilden şehir değişmiş olabilir; sunucu başka şehrin ilçesini kabul etmez).
 */
export function toCoachFormValues(
  coach: CoachProfileRow | null,
  city: string,
  districts: readonly District[] | undefined,
): CoachFormValues {
  if (!coach) {
    return {
      headline: '',
      description: '',
      priceMin: '',
      priceMax: '',
      districts: [],
      certifications: [],
      isListed: true,
    };
  }
  const inCity = districts
    ? coach.districts.filter((name) => districts.some((d) => d.city === city && d.name === name))
    : coach.districts;
  return {
    headline: coach.headline,
    description: coach.description,
    priceMin: String(coach.price_min),
    priceMax: coach.price_max === coach.price_min ? '' : String(coach.price_max),
    districts: inCity,
    certifications: parseCertifications(coach.certifications).map((cert) => ({
      name: cert.name,
      issuer: cert.issuer ?? '',
      year: cert.year ? String(cert.year) : '',
    })),
    isListed: coach.is_listed,
  };
}
