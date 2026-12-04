import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import DiscoverScreen from '@/../app/(tabs)/index';
import { commonSlotsText } from '@/components/players/player-text';
import { usePlayers } from '@/hooks/use-players';
import i18n from '@/lib/i18n';
import {
  activityLabel,
  commonSlots,
  countDiscoverFilters,
  EMPTY_DISCOVER_FILTERS,
  freeTonight,
  istanbulClock,
  rankPlayers,
} from '@/lib/matchmaking';
import type { ProfileRow } from '@/types/domain';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() } }));
jest.mock('@/hooks/use-session', () => ({ useUser: () => ({ id: 'me' }) }));
jest.mock('@/hooks/use-players', () => ({ usePlayers: jest.fn() }));
jest.mock('@/hooks/use-avatar-url', () => ({ useAvatarUrl: () => null }));
jest.mock('@/hooks/use-notifications', () => ({
  useUnreadNotificationCount: () => ({ data: 3 }),
}));
jest.mock('@/components/players/discover-filter-sheet', () => ({
  DiscoverFilterSheet: () => null,
}));

const profile = (overrides: Partial<ProfileRow>): ProfileRow => ({
  id: 'p',
  full_name: 'Örnek Oyuncu',
  avatar_url: null,
  bio: null,
  city: 'İstanbul',
  district: 'Kadıköy',
  self_level: 'intermediate',
  elo: 1200,
  trust_score: 100,
  plays_singles: true,
  plays_doubles: false,
  availability: {},
  role: 'player',
  is_supporter: false,
  last_active_at: null,
  suspended_until: null,
  created_at: '2026-12-01T00:00:00Z',
  updated_at: '2026-12-01T00:00:00Z',
  ...overrides,
});

const me = profile({
  id: 'me',
  full_name: 'Elif Test',
  elo: 1200,
  plays_doubles: true,
  availability: { tue: ['evening'], sat: ['morning'] },
});
const zeynep = profile({
  id: 'z',
  full_name: 'Zeynep Aksoy',
  elo: 1235,
  availability: { tue: ['evening'], sat: ['morning'], sun: ['morning'] },
  last_active_at: '2026-12-01T21:00:00Z',
});
const deniz = profile({
  id: 'd',
  full_name: 'Deniz Kaplan',
  elo: 1262,
  availability: { mon: ['evening'] },
});
const mert = profile({ id: 'm', full_name: 'Mert Yalçın', elo: 1452, self_level: 'advanced' });
const burak = profile({
  id: 'b',
  full_name: 'Burak Şen',
  elo: 1188,
  plays_singles: false,
  plays_doubles: true,
  availability: { tue: ['evening'] },
});
const onlySinglesMe = profile({ ...me, plays_doubles: false });
const all = [zeynep, deniz, mert, burak];

jest.mock('@/hooks/use-profile', () => ({
  useProfile: () => ({
    data: {
      id: 'me',
      full_name: 'Elif Test',
      avatar_url: null,
      bio: null,
      city: 'İstanbul',
      district: 'Kadıköy',
      self_level: 'intermediate',
      elo: 1200,
      trust_score: 100,
      plays_singles: true,
      plays_doubles: true,
      availability: { tue: ['evening'], sat: ['morning'] },
      role: 'player',
      is_supporter: false,
      last_active_at: null,
      created_at: '2026-12-01T00:00:00Z',
      updated_at: '2026-12-01T00:00:00Z',
    },
  }),
}));

// 2026-12-01 Salı, İstanbul 19:00.
const tuesdayEvening = new Date('2026-12-01T16:00:00Z');

describe('eşleşme kuralları', () => {
  it('İstanbul saati UTC+3', () => {
    expect(istanbulClock(tuesdayEvening)).toEqual({ day: 'tue', hour: 19 });
    expect(istanbulClock(new Date('2026-12-01T21:30:00Z'))).toEqual({ day: 'wed', hour: 0 });
  });

  it('ortak müsaitlik haftanın sırasıyla', () => {
    expect(commonSlots(me.availability, zeynep.availability)).toEqual([
      { day: 'tue', slot: 'evening' },
      { day: 'sat', slot: 'morning' },
    ]);
    expect(commonSlotsText(commonSlots(me.availability, zeynep.availability), i18n.t)).toBe(
      'Sal akşam, Cmt sabah',
    );
    expect(
      commonSlotsText(
        [
          { day: 'mon', slot: 'morning' },
          { day: 'tue', slot: 'evening' },
          { day: 'sat', slot: 'morning' },
        ],
        i18n.t,
      ),
    ).toBe('Pzt sabah, Sal akşam +1');
  });

  it('Elo yakınlığı, sonra ortak zaman; oyun türü ortak olmayan çıkar', () => {
    const ranked = rankPlayers(onlySinglesMe, all, EMPTY_DISCOVER_FILTERS);
    expect(ranked.map((r) => r.player.id)).toEqual(['z', 'd', 'm']);
  });

  it('aynı Elo diliminde ortak zamanı çok olan önce', () => {
    const ranked = rankPlayers(me, [deniz, burak], EMPTY_DISCOVER_FILTERS);
    // Deniz 62, Burak 12 puan uzakta (ikisi de 0. dilim); Burak'la Salı akşamı ortak.
    expect(ranked.map((r) => r.player.id)).toEqual(['b', 'd']);
  });

  it('filtreler', () => {
    const advanced = rankPlayers(me, all, { ...EMPTY_DISCOVER_FILTERS, levels: ['advanced'] });
    expect(advanced.map((r) => r.player.id)).toEqual(['m']);
    const doubles = rankPlayers(me, all, { ...EMPTY_DISCOVER_FILTERS, play: 'doubles' });
    expect(doubles.map((r) => r.player.id)).toEqual(['b']);
    const sunday = rankPlayers(me, all, { ...EMPTY_DISCOVER_FILTERS, days: ['sun'] });
    expect(sunday.map((r) => r.player.id)).toEqual(['z']);
    const evenings = rankPlayers(me, all, { ...EMPTY_DISCOVER_FILTERS, slots: ['evening'] });
    expect(evenings.map((r) => r.player.id).sort()).toEqual(['b', 'd', 'z']);
    expect(
      countDiscoverFilters({ ...EMPTY_DISCOVER_FILTERS, days: ['sun'], slots: ['evening'] }),
    ).toBe(1);
  });

  it('bu akşam boş olanlar, 23:00 sonrası boş', () => {
    const ranked = rankPlayers(me, all, EMPTY_DISCOVER_FILTERS);
    expect(
      freeTonight(ranked, tuesdayEvening)
        .map((r) => r.player.id)
        .sort(),
    ).toEqual(['b', 'z']);
    expect(freeTonight(ranked, new Date('2026-12-01T20:30:00Z'))).toEqual([]);
  });

  it('aktiflik kaba gösterilir', () => {
    expect(activityLabel('2026-11-30T21:00:00Z', tuesdayEvening)).toBe('today');
    expect(activityLabel('2026-11-27T21:00:00Z', tuesdayEvening)).toBe('week');
    expect(activityLabel('2026-11-10T21:00:00Z', tuesdayEvening)).toBeNull();
    expect(activityLabel(null, tuesdayEvening)).toBeNull();
  });
});

describe('Keşfet ekranı', () => {
  const metrics = {
    frame: { x: 0, y: 0, width: 402, height: 874 },
    insets: { top: 62, left: 0, right: 0, bottom: 34 },
  };
  const wrapper = ({ children }: { children: ReactNode }) => (
    <SafeAreaProvider initialMetrics={metrics}>{children}</SafeAreaProvider>
  );
  const playersState = (state: object) =>
    jest.mocked(usePlayers).mockReturnValue({
      data: undefined,
      isPending: false,
      isError: false,
      isSuccess: true,
      refetch: jest.fn(),
      ...state,
    } as unknown as ReturnType<typeof usePlayers>);

  it('yüklenirken iskelet', async () => {
    playersState({ isPending: true, isSuccess: false });
    await render(<DiscoverScreen />, { wrapper });
    expect(screen.getByTestId('discover-loading')).toBeTruthy();
  });

  it('öne çıkan kart ve satırlar; dokununca profil açılır', async () => {
    playersState({ data: all });
    await render(<DiscoverScreen />, { wrapper });
    expect(screen.getByText('İstanbul · 4 oyuncu')).toBeTruthy();
    expect(screen.getByText('Sana en uygun')).toBeTruthy();
    await fireEvent.press(screen.getByText('Mert Yalçın'));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/player/[id]', params: { id: 'm' } });
  });

  it('şehirde kimse yoksa boş durum', async () => {
    playersState({ data: [] });
    await render(<DiscoverScreen />, { wrapper });
    expect(screen.getByText('Burada henüz kimse yok')).toBeTruthy();
  });

  it('hata olursa tekrar denenir', async () => {
    const refetch = jest.fn();
    playersState({ isError: true, isSuccess: false, refetch });
    await render(<DiscoverScreen />, { wrapper });
    await fireEvent.press(screen.getByRole('button', { name: 'Tekrar dene' }));
    expect(refetch).toHaveBeenCalled();
  });
});
