/**
 * Keşfet kuralları: kim görünür, hangi sırayla, ortak boş zaman ve "bu akşam" şeridi.
 * Saatler İstanbul saatine göre: Türkiye 2016'dan beri yaz saati uygulamıyor, UTC+3 sabit.
 */
import { DAYS, parseAvailability, SLOTS, type Day, type Slot } from '@/lib/availability';
import { compareTurkish } from '@/lib/locations';
import type { ProfileRow, SelfLevel } from '@/types/domain';

export type DaySlot = { day: Day; slot: Slot };

export type PlayFilter = 'any' | 'singles' | 'doubles';

export type DiscoverFilters = {
  levels: SelfLevel[];
  districts: string[];
  days: Day[];
  slots: Slot[];
  play: PlayFilter;
};

export const EMPTY_DISCOVER_FILTERS: DiscoverFilters = {
  levels: [],
  districts: [],
  days: [],
  slots: [],
  play: 'any',
};

const ISTANBUL_OFFSET_MS = 3 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
/** Elo farkı 100'lük dilimlerle karşılaştırılır: 1210 ile 1290 aynı yakınlıkta sayılır. */
const ELO_BUCKET = 100;

/** İstanbul'da şu an hangi gün ve saat. */
export function istanbulClock(now: Date = new Date()): { day: Day; hour: number } {
  const local = new Date(now.getTime() + ISTANBUL_OFFSET_MS);
  // getUTCDay: 0 = Pazar. DAYS Pazartesi'den başlar.
  const day = DAYS[(local.getUTCDay() + 6) % 7] as Day;
  return { day, hour: local.getUTCHours() };
}

/** İstanbul takvimine göre gün başı (UTC zaman damgası, ms). */
function istanbulDayStart(time: number): number {
  return Math.floor((time + ISTANBUL_OFFSET_MS) / DAY_MS) * DAY_MS - ISTANBUL_OFFSET_MS;
}

/** Son aktiflik etiketi; bir haftadan eskiyse gösterilmez. */
export function activityLabel(
  lastActiveAt: string | null,
  now: Date = new Date(),
): 'today' | 'week' | null {
  if (!lastActiveAt) return null;
  const days = Math.round(
    (istanbulDayStart(now.getTime()) - istanbulDayStart(new Date(lastActiveAt).getTime())) / DAY_MS,
  );
  if (days <= 0) return 'today';
  if (days <= 7) return 'week';
  return null;
}

/** İki oyuncunun ortak müsait dilimleri, haftanın sırasıyla. */
export function commonSlots(
  mine: ProfileRow['availability'],
  theirs: ProfileRow['availability'],
): DaySlot[] {
  const a = parseAvailability(mine);
  const b = parseAvailability(theirs);
  const result: DaySlot[] = [];
  for (const day of DAYS) {
    for (const slot of SLOTS) {
      if (a[day]?.includes(slot) && b[day]?.includes(slot)) result.push({ day, slot });
    }
  }
  return result;
}

/** En az bir oyun türü ortak mı (tekler/çiftler)? */
export function sharesPlayType(me: ProfileRow, other: ProfileRow): boolean {
  return (me.plays_singles && other.plays_singles) || (me.plays_doubles && other.plays_doubles);
}

export function matchesDiscoverFilters(player: ProfileRow, filters: DiscoverFilters): boolean {
  if (filters.levels.length > 0 && !filters.levels.includes(player.self_level)) return false;
  if (filters.districts.length > 0 && !filters.districts.includes(player.district)) return false;
  if (filters.play === 'singles' && !player.plays_singles) return false;
  if (filters.play === 'doubles' && !player.plays_doubles) return false;
  if (filters.days.length > 0 || filters.slots.length > 0) {
    const availability = parseAvailability(player.availability);
    const days = filters.days.length > 0 ? filters.days : DAYS;
    const slots = filters.slots.length > 0 ? filters.slots : SLOTS;
    const free = days.some((day) => slots.some((slot) => availability[day]?.includes(slot)));
    if (!free) return false;
  }
  return true;
}

export function countDiscoverFilters(filters: DiscoverFilters): number {
  return (
    (filters.levels.length > 0 ? 1 : 0) +
    (filters.districts.length > 0 ? 1 : 0) +
    (filters.days.length > 0 || filters.slots.length > 0 ? 1 : 0) +
    (filters.play !== 'any' ? 1 : 0)
  );
}

export type RankedPlayer = { player: ProfileRow; common: DaySlot[] };

/**
 * Keşfet sırası (karar 4): ortak oyun türü olmayanlar çıkar; önce Elo yakınlığı (100'lük
 * dilim), sonra ortak müsait dilim sayısı, sonra son aktiflik.
 */
export function rankPlayers(
  me: ProfileRow,
  players: readonly ProfileRow[],
  filters: DiscoverFilters,
): RankedPlayer[] {
  return players
    .filter((player) => player.id !== me.id)
    .filter((player) => sharesPlayType(me, player))
    .filter((player) => matchesDiscoverFilters(player, filters))
    .map((player) => ({ player, common: commonSlots(me.availability, player.availability) }))
    .sort((a, b) => {
      const eloA = Math.floor(Math.abs(a.player.elo - me.elo) / ELO_BUCKET);
      const eloB = Math.floor(Math.abs(b.player.elo - me.elo) / ELO_BUCKET);
      if (eloA !== eloB) return eloA - eloB;
      if (a.common.length !== b.common.length) return b.common.length - a.common.length;
      const activeA = a.player.last_active_at ? Date.parse(a.player.last_active_at) : 0;
      const activeB = b.player.last_active_at ? Date.parse(b.player.last_active_at) : 0;
      if (activeA !== activeB) return activeB - activeA;
      return compareTurkish(a.player.full_name, b.player.full_name);
    });
}

/**
 * "Bu akşam boş olanlar": bugün akşam dilimi açık olanlar. Akşam bitmişse (23:00 sonrası)
 * şerit gösterilmez.
 */
export function freeTonight(
  ranked: readonly RankedPlayer[],
  now: Date = new Date(),
): RankedPlayer[] {
  const { day, hour } = istanbulClock(now);
  if (hour >= 23) return [];
  return ranked.filter(({ player }) =>
    parseAvailability(player.availability)[day]?.includes('evening'),
  );
}

/** Keşfet filtrelerinde gösterilecek ilçeler: oyuncusu olanlar. */
export function playerDistricts(players: readonly ProfileRow[]): string[] {
  return [...new Set(players.map((player) => player.district))].sort(compareTurkish);
}
