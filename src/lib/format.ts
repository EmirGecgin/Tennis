const LOCALE = 'tr-TR';

/** Ad soyaddan en fazla iki baş harf; Türkçe büyük harf kuralıyla (i → İ). */
export function initials(fullName: string): string {
  const words = fullName.trim().split(/\s+/).filter(Boolean);
  const picked = words.length > 1 ? [words[0], words[words.length - 1]] : words;
  return picked.map((word) => (word?.[0] ?? '').toLocaleUpperCase(LOCALE)).join('');
}

/** Tam sayı TL: 1500 → "1.500". */
export function formatAmount(amount: number): string {
  return Math.round(amount)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function formatPriceRange(min: number, max?: number): string {
  if (max === undefined || max === min) return `₺${formatAmount(min)}`;
  return `₺${formatAmount(min)}–${formatAmount(max)}`;
}

/** Ondalık ayırıcı Türkçede virgül: 4.8 → "4,8". */
export function formatRating(rating: number): string {
  return rating.toFixed(1).replace('.', ',');
}
