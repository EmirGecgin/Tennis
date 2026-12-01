/**
 * Şehir ve ilçe listesinin yardımcıları. Listenin kendisi veritabanındadır (`districts` tablosu);
 * yeni şehir eklemek uygulama güncellemesi gerektirmez.
 */
export type District = { city: string; name: string };

/** Yeni kullanıcıya ilk gösterilen şehir (tanıtım İstanbul'dan başlıyor). */
export const DEFAULT_CITY = 'İstanbul';

/** Önce gösterilecek şehirler; listede olmayan yeni şehirler alfabetik olarak sona eklenir. */
const CITY_ORDER = ['İstanbul', 'Ankara', 'İzmir', 'Antalya', 'Bursa'];

const ALPHABET = 'abcçdefgğhıijklmnoöpqrsştuüvwxyz';
const FOLDED: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' };

/** Türkçe büyük/küçük harf kuralı: "I" → "ı", "İ" → "i". */
function lowerTurkish(value: string): string {
  return value.replace(/I/g, 'ı').replace(/İ/g, 'i').toLowerCase();
}

/** Türk alfabesine göre sıralama (cihazın yerel ayarından bağımsız). */
export function compareTurkish(a: string, b: string): number {
  const left = lowerTurkish(a);
  const right = lowerTurkish(b);
  for (let index = 0; index < Math.min(left.length, right.length); index += 1) {
    const difference = ALPHABET.indexOf(left.charAt(index)) - ALPHABET.indexOf(right.charAt(index));
    if (difference !== 0) return difference;
  }
  return left.length - right.length;
}

/** Arama için: Türkçe küçük harfe çevrilir, aksanlar düşürülür. */
export function foldTurkish(value: string): string {
  return lowerTurkish(value)
    .replace(/[çğıöşü]/g, (letter) => FOLDED[letter] ?? letter)
    .trim();
}

export function listCities(districts: readonly District[]): string[] {
  const rank = (city: string) => {
    const index = CITY_ORDER.indexOf(city);
    return index === -1 ? CITY_ORDER.length : index;
  };
  return [...new Set(districts.map((district) => district.city))].sort(
    (a, b) => rank(a) - rank(b) || compareTurkish(a, b),
  );
}

/**
 * Şehrin ilçeleri, alfabetik. "kadikoy" da "KADIKÖY" de Kadıköy'ü bulur;
 * adı aramayla başlayanlar önce gelir.
 */
export function searchDistricts(
  districts: readonly District[],
  city: string,
  query: string,
): string[] {
  const needle = foldTurkish(query);
  const startsWith = (name: string) => (foldTurkish(name).startsWith(needle) ? 0 : 1);
  return districts
    .filter((district) => district.city === city && foldTurkish(district.name).includes(needle))
    .map((district) => district.name)
    .sort((a, b) => startsWith(a) - startsWith(b) || compareTurkish(a, b));
}
