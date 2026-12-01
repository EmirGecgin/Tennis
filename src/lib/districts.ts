/**
 * İstanbul'un 39 ilçesi. Aynı liste veritabanında da denetlenir
 * (`profiles_district_supported`); ikisinin aynı kaldığı testle doğrulanır.
 */
export const ISTANBUL_DISTRICTS = [
  'Adalar',
  'Arnavutköy',
  'Ataşehir',
  'Avcılar',
  'Bağcılar',
  'Bahçelievler',
  'Bakırköy',
  'Başakşehir',
  'Bayrampaşa',
  'Beşiktaş',
  'Beykoz',
  'Beylikdüzü',
  'Beyoğlu',
  'Büyükçekmece',
  'Çatalca',
  'Çekmeköy',
  'Esenler',
  'Esenyurt',
  'Eyüpsultan',
  'Fatih',
  'Gaziosmanpaşa',
  'Güngören',
  'Kadıköy',
  'Kağıthane',
  'Kartal',
  'Küçükçekmece',
  'Maltepe',
  'Pendik',
  'Sancaktepe',
  'Sarıyer',
  'Silivri',
  'Sultanbeyli',
  'Sultangazi',
  'Şile',
  'Şişli',
  'Tuzla',
  'Ümraniye',
  'Üsküdar',
  'Zeytinburnu',
] as const;

export type District = (typeof ISTANBUL_DISTRICTS)[number];

export const DEFAULT_CITY = 'İstanbul';

const FOLDED: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' };

/** Arama için: Türkçe büyük/küçük harf kuralı uygulanır, aksanlar düşürülür. */
export function foldTurkish(value: string): string {
  return value
    .replace(/I/g, 'ı')
    .replace(/İ/g, 'i')
    .toLowerCase()
    .replace(/[çğıöşü]/g, (letter) => FOLDED[letter] ?? letter)
    .trim();
}

/** "kadikoy" da "KADIKÖY" de Kadıköy'ü bulur; ada baştan uyanlar önce gelir. */
export function searchDistricts(query: string): District[] {
  const needle = foldTurkish(query);
  if (!needle) return [...ISTANBUL_DISTRICTS];
  const matches = ISTANBUL_DISTRICTS.filter((name) => foldTurkish(name).includes(needle));
  const startsWith = (name: District) => (foldTurkish(name).startsWith(needle) ? 0 : 1);
  return matches.sort((a, b) => startsWith(a) - startsWith(b));
}
