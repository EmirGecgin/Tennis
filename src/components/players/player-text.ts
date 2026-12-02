import type { TFunction } from 'i18next';

import { activityLabel, type DaySlot } from '@/lib/matchmaking';
import type { ProfileRow } from '@/types/domain';

const SHOWN_SLOTS = 2;

/** "Sal akşam, Cmt sabah +2". Ortak dilim yoksa `null`. */
export function commonSlotsText(common: readonly DaySlot[], t: TFunction): string | null {
  if (common.length === 0) return null;
  const shown = common
    .slice(0, SHOWN_SLOTS)
    .map(
      ({ day, slot }) =>
        `${t(`availability.day.${day}`)} ${t(`availability.slot.${slot}`).toLocaleLowerCase('tr')}`,
    )
    .join(', ');
  const rest = common.length - SHOWN_SLOTS;
  return rest > 0 ? `${shown} ${t('discover.commonMore', { count: rest })}` : shown;
}

/** Kartın alt satırı: ilçe (hocaysa rolüyle), ortak zaman, aktiflik. */
export function playerSubtitle(
  player: ProfileRow,
  common: readonly DaySlot[],
  t: TFunction,
  now: Date = new Date(),
): string {
  const place =
    player.role === 'coach' ? `${player.district} · ${t('role.coach')}` : player.district;
  const slots = commonSlotsText(common, t);
  const activity = activityLabel(player.last_active_at, now);
  return [
    place,
    slots ? t('discover.common', { slots }) : null,
    activity ? t(`discover.activity.${activity}`) : null,
  ]
    .filter(Boolean)
    .join(' · ');
}
