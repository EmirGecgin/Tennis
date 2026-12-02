/**
 * Teklif saatleri: önümüzdeki 14 gün, 07:00–22:30 arası yarım saatlik başlangıçlar.
 * Hepsi İstanbul saatiyle seçilir ve UTC olarak saklanır. Türkiye 2016'dan beri yaz saati
 * uygulamıyor: fark her zaman +3.
 */
import { DAYS, type Day, type Slot } from '@/lib/availability';

const OFFSET_MS = 3 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export const BOOKING_DAYS = 14;
export const FIRST_START_MINUTES = 7 * 60;
export const LAST_START_MINUTES = 22 * 60 + 30;
export const STEP_MINUTES = 30;
/** Şimdiden bu kadar yakın saatler önerilemez (karşı tarafa yanıt süresi). */
export const MIN_LEAD_MINUTES = 60;

/** İstanbul takvim günü: "2026-12-05". */
export type LocalDate = string;

export type DayOption = {
  date: LocalDate;
  day: Day;
  dayOfMonth: number;
  month: number;
  offset: number;
};

function localParts(time: number) {
  const local = new Date(time + OFFSET_MS);
  return {
    year: local.getUTCFullYear(),
    month: local.getUTCMonth(),
    date: local.getUTCDate(),
    weekday: local.getUTCDay(),
    minutes: local.getUTCHours() * 60 + local.getUTCMinutes(),
  };
}

const pad = (value: number) => String(value).padStart(2, '0');

/** Bugünden başlayarak 14 gün. */
export function bookingDays(now: Date = new Date()): DayOption[] {
  return Array.from({ length: BOOKING_DAYS }, (_, offset) => {
    const parts = localParts(now.getTime() + offset * DAY_MS);
    return {
      date: `${parts.year}-${pad(parts.month + 1)}-${pad(parts.date)}`,
      day: DAYS[(parts.weekday + 6) % 7] as Day,
      dayOfMonth: parts.date,
      month: parts.month,
      offset,
    };
  });
}

/** İstanbul tarihi + dakika → UTC ISO zaman damgası. */
export function toUtcIso(date: LocalDate, minutes: number): string {
  const [year, month, day] = date.split('-').map(Number) as [number, number, number];
  const utc = Date.UTC(year, month - 1, day, 0, minutes) - OFFSET_MS;
  return new Date(utc).toISOString();
}

/** "19:30" */
export function formatMinutes(minutes: number): string {
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

/** Bir günün seçilebilir başlangıçları; bugünse en az bir saat sonrası. */
export function startTimes(date: LocalDate, now: Date = new Date()): number[] {
  const earliest = now.getTime() + MIN_LEAD_MINUTES * 60 * 1000;
  const result: number[] = [];
  for (let m = FIRST_START_MINUTES; m <= LAST_START_MINUTES; m += STEP_MINUTES) {
    if (Date.parse(toUtcIso(date, m)) >= earliest) result.push(m);
  }
  return result;
}

/** Başlangıç dakikasının müsaitlik dilimi: sabah 07–12, öğle 12–17, akşam 17–23. */
export function slotOf(minutes: number): Slot {
  if (minutes < 12 * 60) return 'morning';
  if (minutes < 17 * 60) return 'afternoon';
  return 'evening';
}

/** Saklanan zamanı İstanbul'a göre parçalar (ekranda göstermek için). */
export function describeTime(
  iso: string,
  now: Date = new Date(),
): {
  day: Day;
  dayOfMonth: number;
  month: number;
  time: string;
  slot: Slot;
  /** Bugüne göre gün farkı: 0 bugün, 1 yarın. */
  offset: number;
} {
  const time = Date.parse(iso);
  const parts = localParts(time);
  const today = localParts(now.getTime());
  const offset = Math.round(
    (Date.UTC(parts.year, parts.month, parts.date) -
      Date.UTC(today.year, today.month, today.date)) /
      DAY_MS,
  );
  return {
    day: DAYS[(parts.weekday + 6) % 7] as Day,
    dayOfMonth: parts.date,
    month: parts.month,
    time: formatMinutes(parts.minutes),
    slot: slotOf(parts.minutes),
    offset,
  };
}

/** İstanbul saatine göre takvim tarihi (yıl dahil), ör. skor kartı için. */
export function istanbulDate(iso: string): { year: number; month: number; date: number } {
  const { year, month, date } = localParts(Date.parse(iso));
  return { year, month, date };
}
