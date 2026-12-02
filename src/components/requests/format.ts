import type { TFunction } from 'i18next';

import { describeTime, istanbulDate } from '@/lib/time-slots';

/** "Bugün 19:00", "Yarın 08:30", "Cum 5 Ara 19:00" (İstanbul saati). */
export function formatProposedTime(iso: string, t: TFunction, now: Date = new Date()): string {
  const parts = describeTime(iso, now);
  const months = t('time.monthShort', { returnObjects: true }) as string[];
  const when =
    parts.offset === 0
      ? t('time.today')
      : parts.offset === 1
        ? t('time.tomorrow')
        : t('time.dateShort', {
            day: t(`availability.day.${parts.day}`),
            date: parts.dayOfMonth,
            month: months[parts.month] ?? '',
          });
  return t('time.at', { when, time: parts.time });
}

type Level = 'beginner' | 'intermediate' | 'advanced' | 'pro';

/** "Orta – İleri", "İleri", ya da sınır yoksa "Bütün seviyeler". */
export function levelRangeLabel(min: Level | null, max: Level | null, t: TFunction): string {
  if (!min && !max) return t('request.detail.anyLevel');
  if (min && max && min !== max) return `${t(`level.${min}`)} – ${t(`level.${max}`)}`;
  const only = (min ?? max) as Level;
  return t(`level.${only}`);
}

/** "24 Kasım 2026" (İstanbul saati). */
export function formatLongDate(iso: string, t: TFunction): string {
  const { year, month, date } = istanbulDate(iso);
  const months = t('time.monthLong', { returnObjects: true }) as string[];
  return t('time.dateLong', { date, month: months[month] ?? '', year });
}
