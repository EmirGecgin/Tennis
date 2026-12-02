import { distanceKm, type Coordinates } from '@/lib/geo';
import { compareTurkish } from '@/lib/locations';
import type { CourtSummary, CourtSurface } from '@/types/domain';

export const COURT_SURFACES: readonly CourtSurface[] = ['hard', 'clay', 'grass', 'carpet'];

export type CourtSetting = 'any' | 'indoor' | 'outdoor';

export type CourtFilters = {
  /** Boşsa bütün zeminler. Birden fazla seçilirse herhangi birine sahip kortlar. */
  surfaces: CourtSurface[];
  setting: CourtSetting;
  /** Boşsa şehrin bütün ilçeleri. */
  districts: string[];
};

export const EMPTY_FILTERS: CourtFilters = { surfaces: [], setting: 'any', districts: [] };

export function countActiveFilters(filters: CourtFilters): number {
  return (
    (filters.surfaces.length > 0 ? 1 : 0) +
    (filters.setting !== 'any' ? 1 : 0) +
    (filters.districts.length > 0 ? 1 : 0)
  );
}

export function matchesFilters(court: CourtSummary, filters: CourtFilters): boolean {
  if (filters.surfaces.length > 0 && !court.surfaces.some((s) => filters.surfaces.includes(s))) {
    return false;
  }
  if (filters.setting === 'indoor' && !court.has_indoor) return false;
  if (filters.setting === 'outdoor' && !court.has_outdoor) return false;
  if (filters.districts.length > 0 && !filters.districts.includes(court.district)) return false;
  return true;
}

/** Kullanıcı şehrin kortlarına bundan uzaksa konumu sıralamada kullanılmaz. */
export const NEARBY_LIMIT_KM = 100;

/**
 * Konum yalnızca şehirdeki en yakın kort makul uzaklıktaysa anlamlıdır; kullanıcı başka
 * şehirdeyse "10.000 km" gibi uzaklıklar göstermek yerine `null` döner.
 */
export function relevantOrigin(
  courts: readonly CourtSummary[],
  origin: Coordinates | null,
): Coordinates | null {
  if (!origin || courts.length === 0) return null;
  const nearest = Math.min(
    ...courts.map((court) => distanceKm(origin, { latitude: court.lat, longitude: court.lng })),
  );
  return nearest <= NEARBY_LIMIT_KM ? origin : null;
}

export type RankedCourt = CourtSummary & {
  distanceKm: number | null;
  /** Pin ve öne çıkan kartta gösterilecek zemin: filtrelenen zemin varsa o, yoksa ilki. */
  primarySurface: CourtSurface;
};

/**
 * Filtreler uygulanır; konum varsa en yakından uzağa, yoksa ilçe ve ada göre sıralanır.
 */
export function rankCourts(
  courts: readonly CourtSummary[],
  filters: CourtFilters,
  origin: Coordinates | null,
): RankedCourt[] {
  const ranked = courts
    .filter((court) => matchesFilters(court, filters))
    .map((court) => ({
      ...court,
      primarySurface:
        court.surfaces.find((surface) => filters.surfaces.includes(surface)) ??
        court.surfaces[0] ??
        'hard',
      distanceKm: origin ? distanceKm(origin, { latitude: court.lat, longitude: court.lng }) : null,
    }));
  return ranked.sort((a, b) => {
    if (a.distanceKm !== null && b.distanceKm !== null && a.distanceKm !== b.distanceKm) {
      return a.distanceKm - b.distanceKm;
    }
    return compareTurkish(a.district, b.district) || compareTurkish(a.name, b.name);
  });
}

/** Filtre sayfasında yalnızca kortu olan ilçeler gösterilir. */
export function courtDistricts(courts: readonly CourtSummary[]): string[] {
  return [...new Set(courts.map((court) => court.district))].sort(compareTurkish);
}

export function toggle<T>(list: readonly T[], item: T): T[] {
  return list.includes(item) ? list.filter((value) => value !== item) : [...list, item];
}
