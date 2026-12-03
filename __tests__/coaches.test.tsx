import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import CoachesScreen from '@/../app/(tabs)/coaches';
import { useCoaches } from '@/hooks/use-coaches';
import {
  coachDistricts,
  countCoachFilters,
  EMPTY_COACH_FILTERS,
  rankCoaches,
  weightedRating,
} from '@/lib/coach-filters';
import type { CoachListing } from '@/types/domain';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));
jest.mock('@/hooks/use-session', () => ({ useUser: () => ({ id: 'me' }) }));
jest.mock('@/hooks/use-profile', () => ({ useProfile: () => ({ data: { city: 'İstanbul' } }) }));
jest.mock('@/hooks/use-coaches', () => ({ useCoaches: jest.fn() }));
jest.mock('@/hooks/use-avatar-url', () => ({ useAvatarUrl: () => null }));
jest.mock('@/api/coaches', () => ({ getGalleryUrl: (path: string) => `https://ornek/${path}` }));
jest.mock('@/components/coaches/coach-filter-sheet', () => ({ CoachFilterSheet: () => null }));

const NOW = new Date('2026-12-03T12:00:00Z').getTime();
const future = '2026-12-10T00:00:00Z';
const past = '2026-12-01T00:00:00Z';

const coach = (id: string, overrides: Partial<CoachListing> = {}): CoachListing => ({
  user_id: id,
  headline: `${id} başlık`,
  price_min: 1000,
  price_max: 1200,
  districts: ['Kadıköy'],
  gallery: [],
  verification_status: 'none',
  listed_until: null,
  is_featured_until: null,
  rating_avg: 0,
  rating_count: 0,
  created_at: '2026-12-01T00:00:00Z',
  profile: { full_name: `Hoca ${id}`, avatar_url: null, city: 'İstanbul' },
  ...overrides,
});

describe('Hoca filtre ve sırası', () => {
  it('öne çıkan → doğrulanmış → ağırlıklı puan → yeni', () => {
    const coaches = [
      coach('yeni', { created_at: '2026-12-02T00:00:00Z' }),
      coach('eski'),
      coach('puanli', { rating_avg: 4.8, rating_count: 12 }),
      coach('tekBes', { rating_avg: 5, rating_count: 1 }),
      coach('dogrulanmis', { verification_status: 'verified' }),
      coach('one', { is_featured_until: future }),
      coach('suresiBitti', { is_featured_until: past }),
    ];
    expect(rankCoaches(coaches, EMPTY_COACH_FILTERS, NOW).map((c) => c.user_id)).toEqual([
      'one',
      'dogrulanmis',
      'puanli',
      'tekBes',
      'yeni',
      'eski',
      'suresiBitti',
    ]);
  });

  it('az yorumlu 5,0 çok yorumlu 4,8in önüne geçmez', () => {
    expect(weightedRating({ rating_avg: 4.8, rating_count: 12 })).toBeGreaterThan(
      weightedRating({ rating_avg: 5, rating_count: 1 }),
    );
  });

  it('ilan süresi bitmiş hoca listelenmez', () => {
    const ranked = rankCoaches(
      [coach('acik', { listed_until: future }), coach('bitti', { listed_until: past })],
      EMPTY_COACH_FILTERS,
      NOW,
    );
    expect(ranked.map((c) => c.user_id)).toEqual(['acik']);
  });

  it('filtreler', () => {
    const coaches = [
      coach('a', { districts: ['Beşiktaş', 'Şişli'], price_min: 700 }),
      coach('b', { districts: ['Kadıköy'], price_min: 1500, rating_avg: 4.6, rating_count: 3 }),
      coach('c', { verification_status: 'verified', rating_avg: 4.2, rating_count: 5 }),
    ];
    const ids = (filters: Partial<typeof EMPTY_COACH_FILTERS>) =>
      rankCoaches(coaches, { ...EMPTY_COACH_FILTERS, ...filters }, NOW)
        .map((c) => c.user_id)
        .sort();
    expect(ids({ districts: ['Şişli'] })).toEqual(['a']);
    expect(ids({ maxPrice: 1000 })).toEqual(['a', 'c']);
    // Yorumu olmayan hoca puan filtresine takılır.
    expect(ids({ minRating: 4 })).toEqual(['b', 'c']);
    expect(ids({ minRating: 4.5 })).toEqual(['b']);
    expect(ids({ verifiedOnly: true })).toEqual(['c']);
    expect(countCoachFilters({ ...EMPTY_COACH_FILTERS, maxPrice: 750, verifiedOnly: true })).toBe(
      2,
    );
  });

  it('filtredeki ilçeler Türkçe sırayla ve tekrarsız', () => {
    expect(coachDistricts([coach('a', { districts: ['Şişli', 'Beşiktaş'] }), coach('b')])).toEqual([
      'Beşiktaş',
      'Kadıköy',
      'Şişli',
    ]);
  });
});

describe('Hocalar ekranı', () => {
  const metrics = {
    frame: { x: 0, y: 0, width: 402, height: 874 },
    insets: { top: 62, left: 0, right: 0, bottom: 34 },
  };
  const wrapper = ({ children }: { children: ReactNode }) => (
    <SafeAreaProvider initialMetrics={metrics}>{children}</SafeAreaProvider>
  );
  const coachesState = (state: object) =>
    jest.mocked(useCoaches).mockReturnValue({
      data: undefined,
      isPending: false,
      isError: false,
      isSuccess: true,
      refetch: jest.fn(),
      ...state,
    } as unknown as ReturnType<typeof useCoaches>);

  it('yüklenirken iskelet', async () => {
    coachesState({ isPending: true, isSuccess: false });
    await render(<CoachesScreen />, { wrapper });
    expect(screen.getByTestId('coaches-loading')).toBeTruthy();
  });

  it('öne çıkanlar şeritte, geri kalanı listede', async () => {
    coachesState({
      data: [
        coach('gizem', { is_featured_until: '2999-01-01T00:00:00Z' }),
        coach('emre', { verification_status: 'verified', gallery: ['emre/a.jpg'] }),
      ],
    });
    await render(<CoachesScreen />, { wrapper });
    expect(screen.getByText('İstanbul · 2 hoca')).toBeTruthy();
    expect(screen.getByText('Öne çıkanlar')).toBeTruthy();
    expect(screen.getByText('Tüm hocalar')).toBeTruthy();
    expect(screen.getByText('Hoca gizem')).toBeTruthy();
    expect(screen.getByText('Hoca emre')).toBeTruthy();
    expect(screen.getByText('Doğrulanmış')).toBeTruthy();
    await fireEvent.press(screen.getByText('Hoca emre'));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/coach/[id]', params: { id: 'emre' } });
  });

  it('şehirde hoca yoksa boş durum', async () => {
    coachesState({ data: [] });
    await render(<CoachesScreen />, { wrapper });
    expect(screen.getByText('Bu şehirde henüz hoca yok')).toBeTruthy();
  });

  it('hata olursa tekrar denenir', async () => {
    const refetch = jest.fn();
    coachesState({ isError: true, isSuccess: false, refetch });
    await render(<CoachesScreen />, { wrapper });
    await fireEvent.press(screen.getByRole('button', { name: 'Tekrar dene' }));
    expect(refetch).toHaveBeenCalled();
  });
});
