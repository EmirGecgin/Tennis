const DAY_MS = 24 * 60 * 60 * 1000;

export function isSuspended(until: string | null | undefined, now: Date = new Date()): boolean {
  return Boolean(until && Date.parse(until) > now.getTime());
}

/** Askı 50 yıldan uzunsa "kalıcı" gösterilir (karar 5: kalıcı = uzak bir tarih). */
export function isPermanentSuspension(until: string, now: Date = new Date()): boolean {
  return Date.parse(until) - now.getTime() > 50 * 365 * DAY_MS;
}
