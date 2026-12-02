/** Konum yardımcıları. Kullanıcının konumu yalnızca telefonda kullanılır, sunucuya gitmez. */
export type Coordinates = { latitude: number; longitude: number };

export type MapRegion = Coordinates & { latitudeDelta: number; longitudeDelta: number };

/**
 * Konum izni yokken haritanın açıldığı yer: şehir merkezinin yaklaşık koordinatı.
 * Yeni şehir eklenince buraya da eklenir; eksikse Türkiye geneli gösterilir.
 */
export const CITY_CENTERS: Record<string, Coordinates> = {
  İstanbul: { latitude: 41.015, longitude: 28.979 },
  Ankara: { latitude: 39.925, longitude: 32.837 },
  İzmir: { latitude: 38.423, longitude: 27.143 },
  Antalya: { latitude: 36.897, longitude: 30.713 },
  Bursa: { latitude: 40.188, longitude: 29.061 },
};

const TURKEY: MapRegion = { latitude: 39.0, longitude: 35.2, latitudeDelta: 8, longitudeDelta: 14 };
const CITY_DELTA = 0.3;
const NEARBY_DELTA = 0.06;
/** Tek kort ya da birbirine çok yakın kortlarda haritanın fazla yakınlaşmaması için. */
const MIN_DELTA = 0.03;
const PADDING = 1.4;

const EARTH_RADIUS_KM = 6371;
const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/** İki nokta arasındaki kuş uçuşu uzaklık (km, haversine). */
export function distanceKm(from: Coordinates, to: Coordinates): number {
  const dLat = toRadians(to.latitude - from.latitude);
  const dLng = toRadians(to.longitude - from.longitude);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(from.latitude)) * Math.cos(toRadians(to.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(a)));
}

export function cityRegion(city: string): MapRegion {
  const center = CITY_CENTERS[city];
  if (!center) return TURKEY;
  return { ...center, latitudeDelta: CITY_DELTA, longitudeDelta: CITY_DELTA };
}

export function nearbyRegion(point: Coordinates): MapRegion {
  return { ...point, latitudeDelta: NEARBY_DELTA, longitudeDelta: NEARBY_DELTA };
}

/** Bütün noktaları kenarlarda pay bırakarak gösteren bölge; nokta yoksa `null`. */
export function regionForPoints(points: readonly Coordinates[]): MapRegion | null {
  const [first] = points;
  if (!first) return null;
  let minLat = first.latitude;
  let maxLat = first.latitude;
  let minLng = first.longitude;
  let maxLng = first.longitude;
  for (const point of points) {
    minLat = Math.min(minLat, point.latitude);
    maxLat = Math.max(maxLat, point.latitude);
    minLng = Math.min(minLng, point.longitude);
    maxLng = Math.max(maxLng, point.longitude);
  }
  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta: Math.max((maxLat - minLat) * PADDING, MIN_DELTA),
    longitudeDelta: Math.max((maxLng - minLng) * PADDING, MIN_DELTA),
  };
}

/** 0,85 km → { unit: 'm', value: '850' }; 12,34 km → { unit: 'km', value: '12' }. */
export function formatDistance(km: number): { unit: 'm' | 'km'; value: string } {
  if (km < 1) return { unit: 'm', value: String(Math.max(10, Math.round((km * 1000) / 10) * 10)) };
  if (km < 10) return { unit: 'km', value: km.toFixed(1).replace('.', ',') };
  return { unit: 'km', value: String(Math.round(km)) };
}
