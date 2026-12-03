import { compareTurkish } from '@/lib/locations';
import type { CoachListing } from '@/types/domain';

/** Fiyat filtresindeki üst sınırlar (saatlik ders, TL). */
export const COACH_PRICE_STEPS = [750, 1000, 1500, 2000] as const;
export type CoachPriceStep = (typeof COACH_PRICE_STEPS)[number];

export const COACH_RATING_STEPS = [4, 4.5] as const;
export type CoachRatingStep = (typeof COACH_RATING_STEPS)[number];

export type CoachFilters = {
  /** Boşsa şehrin bütün ilçeleri; birden fazlaysa herhangi birinde ders veren. */
  districts: string[];
  /** Bu fiyattan (ya da daha ucuza) ders verebilen; `null` sınırsız. */
  maxPrice: CoachPriceStep | null;
  /** En az bu puan; yorumu olmayan hoca bu filtreye takılır. */
  minRating: CoachRatingStep | null;
  verifiedOnly: boolean;
};

export const EMPTY_COACH_FILTERS: CoachFilters = {
  districts: [],
  maxPrice: null,
  minRating: null,
  verifiedOnly: false,
};

export function countCoachFilters(filters: CoachFilters): number {
  return (
    (filters.districts.length > 0 ? 1 : 0) +
    (filters.maxPrice !== null ? 1 : 0) +
    (filters.minRating !== null ? 1 : 0) +
    (filters.verifiedOnly ? 1 : 0)
  );
}

const isFuture = (value: string | null, now: number) =>
  value !== null && new Date(value).getTime() > now;

export function isFeatured(
  coach: Pick<CoachListing, 'is_featured_until'>,
  now = Date.now(),
): boolean {
  return isFuture(coach.is_featured_until, now);
}

/** Ücretli dönemde (Faz 7) aboneliği biten hoca listede görünmez; şimdilik `listed_until` boş. */
export function isActiveListing(coach: CoachListing, now = Date.now()): boolean {
  return coach.listed_until === null || isFuture(coach.listed_until, now);
}

export function matchesCoachFilters(coach: CoachListing, filters: CoachFilters): boolean {
  if (
    filters.districts.length > 0 &&
    !coach.districts.some((district) => filters.districts.includes(district))
  ) {
    return false;
  }
  if (filters.maxPrice !== null && coach.price_min > filters.maxPrice) return false;
  if (
    filters.minRating !== null &&
    (coach.rating_count === 0 || coach.rating_avg < filters.minRating)
  ) {
    return false;
  }
  if (filters.verifiedOnly && coach.verification_status !== 'verified') return false;
  return true;
}

/**
 * Yorum sayısıyla ağırlıklı puan: az yorumlu 5,0 çok yorumlu 4,8'in önüne geçmesin.
 * Her hocaya `PRIOR_COUNT` tane `PRIOR_RATING` puanlık sanal yorum eklenmiş gibi hesaplanır.
 */
const PRIOR_COUNT = 3;
const PRIOR_RATING = 3.5;

export function weightedRating(coach: Pick<CoachListing, 'rating_avg' | 'rating_count'>): number {
  return (
    (coach.rating_avg * coach.rating_count + PRIOR_RATING * PRIOR_COUNT) /
    (coach.rating_count + PRIOR_COUNT)
  );
}

/** Sıra (plan): öne çıkan → doğrulanmış → ağırlıklı puan → yeni. */
export function rankCoaches(
  coaches: readonly CoachListing[],
  filters: CoachFilters,
  now = Date.now(),
): CoachListing[] {
  const verified = (coach: CoachListing) => (coach.verification_status === 'verified' ? 1 : 0);
  const featured = (coach: CoachListing) => (isFeatured(coach, now) ? 1 : 0);
  return coaches
    .filter((coach) => isActiveListing(coach, now) && matchesCoachFilters(coach, filters))
    .sort(
      (a, b) =>
        featured(b) - featured(a) ||
        verified(b) - verified(a) ||
        weightedRating(b) - weightedRating(a) ||
        b.created_at.localeCompare(a.created_at),
    );
}

/** Filtre sayfasında yalnızca en az bir hocanın ders verdiği ilçeler. */
export function coachDistricts(coaches: readonly CoachListing[]): string[] {
  return [...new Set(coaches.flatMap((coach) => coach.districts))].sort(compareTurkish);
}
