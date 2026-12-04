import type { TFunction } from 'i18next';

import { describeTime, istanbulDate } from '@/lib/time-slots';

export { isPermanentSuspension, isSuspended } from '@/lib/suspension';

export const SUSPENSION_CHOICES = ['1d', '7d', '30d', 'permanent'] as const;
export type SuspensionChoice = (typeof SUSPENSION_CHOICES)[number];

const DAY_MS = 24 * 60 * 60 * 1000;
const DAYS: Record<Exclude<SuspensionChoice, 'permanent'>, number> = {
  '1d': 1,
  '7d': 7,
  '30d': 30,
};

/** "Kalıcı" askı uzak bir tarihtir (karar 5); admin istediğinde kaldırır. */
export const PERMANENT_SUSPENSION_YEARS = 100;

export function suspensionEnd(choice: SuspensionChoice, now: Date = new Date()): string {
  if (choice === 'permanent') {
    const end = new Date(now);
    end.setUTCFullYear(end.getUTCFullYear() + PERMANENT_SUSPENSION_YEARS);
    return end.toISOString();
  }
  return new Date(now.getTime() + DAYS[choice] * DAY_MS).toISOString();
}

/** "12 Ara 2026, 18:00" (İstanbul saati). */
export function formatDateTime(iso: string, t: TFunction): string {
  const { year, month, date } = istanbulDate(iso);
  const months = t('time.monthShort', { returnObjects: true }) as string[];
  return `${date} ${months[month] ?? ''} ${year}, ${describeTime(iso).time}`;
}

export const SUSPENSION_REASON_MIN = 3;
export const ADMIN_NOTE_MAX = 300;
