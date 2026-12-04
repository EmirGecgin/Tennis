/** "1.2.3" → [1, 2, 3]; sayı olmayan parça varsa `null`. */
function parse(version: string): number[] | null {
  const parts = version.trim().split('.');
  if (parts.length === 0 || parts.some((part) => !/^\d+$/.test(part))) return null;
  return parts.map(Number);
}

/**
 * Yüklü sürüm en düşük desteklenen sürümden eskiyse `true`. Sürümlerden biri okunamazsa
 * kimse kilitlenmesin diye `false` döner.
 */
export function isOlderVersion(
  current: string | null | undefined,
  minimum: string | null | undefined,
) {
  if (!current || !minimum) return false;
  const a = parse(current);
  const b = parse(minimum);
  if (!a || !b) return false;
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    const diff = (a[i] ?? 0) - (b[i] ?? 0);
    if (diff !== 0) return diff < 0;
  }
  return false;
}
