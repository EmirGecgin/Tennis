import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { router } from 'expo-router';

import CourtsScreen from '@/../app/(tabs)/courts';
import { useCourts } from '@/hooks/use-courts';
import { useLocation } from '@/hooks/use-location';
import {
  countActiveFilters,
  courtDistricts,
  EMPTY_FILTERS,
  rankCourts,
  relevantOrigin,
  toggle,
} from '@/lib/court-filters';
import { cityRegion, distanceKm, formatDistance, regionForPoints } from '@/lib/geo';
import type { CourtSummary } from '@/types/domain';

jest.mock('expo-router', () => ({ router: { push: jest.fn(), back: jest.fn() } }));
jest.mock('@/hooks/use-session', () => ({ useUser: () => ({ id: 'kullanici' }) }));
jest.mock('@/hooks/use-profile', () => ({ useProfile: () => ({ data: { city: 'İstanbul' } }) }));
jest.mock('@/hooks/use-districts', () => ({
  useDistricts: () => ({ data: [{ city: 'İstanbul', name: 'Kadıköy' }] }),
}));
jest.mock('@/hooks/use-courts', () => ({ useCourts: jest.fn() }));
jest.mock('@/hooks/use-location', () => ({ useLocation: jest.fn() }));
// Alt sayfa bu testlerin konusu değil; sağlayıcı gerektirmesin.
jest.mock('@/components/courts/court-filter-sheet', () => {
  const actual = jest.requireActual('@/components/courts/court-filter-sheet');
  return { ...actual, CourtFilterSheet: () => null };
});

const metrics = {
  frame: { x: 0, y: 0, width: 402, height: 874 },
  insets: { top: 62, left: 0, right: 0, bottom: 34 },
};
function wrapper({ children }: { children: ReactNode }) {
  return <SafeAreaProvider initialMetrics={metrics}>{children}</SafeAreaProvider>;
}

const court = (overrides: Partial<CourtSummary>): CourtSummary => ({
  id: 'kort',
  name: 'ÖRNEK Kort',
  address: null,
  city: 'İstanbul',
  district: 'Kadıköy',
  lat: 40.99,
  lng: 29.03,
  surfaces: ['hard'],
  has_indoor: false,
  has_outdoor: true,
  court_count: null,
  phone: null,
  website: null,
  photos: [],
  is_verified: true,
  ...overrides,
});

const kadikoy = court({ id: 'k', name: 'ÖRNEK Kadıköy', district: 'Kadıköy', surfaces: ['hard'] });
const besiktas = court({
  id: 'b',
  name: 'ÖRNEK Beşiktaş',
  district: 'Beşiktaş',
  lat: 41.043,
  lng: 29.007,
  surfaces: ['hard', 'clay'],
  has_indoor: true,
});
const sariyer = court({
  id: 's',
  name: 'ÖRNEK Sarıyer',
  district: 'Sarıyer',
  lat: 41.167,
  lng: 29.05,
  surfaces: ['clay'],
  is_verified: false,
});
const all = [kadikoy, besiktas, sariyer];

describe('geo', () => {
  it('İstanbul içi uzaklığı makul hesaplar', () => {
    const km = distanceKm(
      { latitude: 40.99, longitude: 29.03 },
      { latitude: 41.043, longitude: 29.007 },
    );
    expect(km).toBeGreaterThan(5);
    expect(km).toBeLessThan(7);
  });

  it.each([
    [0.004, 'm', '10'],
    [0.853, 'm', '850'],
    [1.25, 'km', '1,3'],
    [12.6, 'km', '13'],
  ] as const)('%f km → %s %s', (km, unit, value) => {
    expect(formatDistance(km)).toEqual({ unit, value });
  });

  it('noktaları kapsayan bölge, tek noktada fazla yakınlaşmaz', () => {
    const single = regionForPoints([{ latitude: 41, longitude: 29 }]);
    expect(single?.latitudeDelta).toBeGreaterThan(0);
    expect(regionForPoints([])).toBeNull();
  });

  it('bilinmeyen şehirde Türkiye geneli açılır', () => {
    expect(cityRegion('Trabzon').latitudeDelta).toBeGreaterThan(
      cityRegion('İstanbul').latitudeDelta,
    );
  });
});

describe('kort filtreleri', () => {
  it('konum yokken ilçeye göre Türkçe sıralar', () => {
    expect(rankCourts(all, EMPTY_FILTERS, null).map((c) => c.district)).toEqual([
      'Beşiktaş',
      'Kadıköy',
      'Sarıyer',
    ]);
  });

  it('konum varken en yakından sıralar', () => {
    const origin = { latitude: 41.16, longitude: 29.05 };
    const ranked = rankCourts(all, EMPTY_FILTERS, origin);
    expect(ranked[0]?.id).toBe('s');
    expect(ranked[0]?.distanceKm).toBeLessThan(1);
  });

  it('zeminlerden herhangi biri, açık/kapalı ve ilçe filtresi', () => {
    const clay = rankCourts(all, { ...EMPTY_FILTERS, surfaces: ['clay'] }, null);
    expect(clay.map((c) => c.id)).toEqual(['b', 's']);
    const indoor = rankCourts(all, { ...EMPTY_FILTERS, setting: 'indoor' }, null);
    expect(indoor.map((c) => c.id)).toEqual(['b']);
    const district = rankCourts(all, { ...EMPTY_FILTERS, districts: ['Kadıköy'] }, null);
    expect(district.map((c) => c.id)).toEqual(['k']);
  });

  it('şehir dışındaki konum yok sayılır', () => {
    const cupertino = { latitude: 37.33, longitude: -122.03 };
    expect(relevantOrigin(all, cupertino)).toBeNull();
    const nearby = { latitude: 40.99, longitude: 29.03 };
    expect(relevantOrigin(all, nearby)).toEqual(nearby);
    expect(relevantOrigin([], nearby)).toBeNull();
  });

  it('pin rengi filtrelenen zemini öne alır', () => {
    const plain = rankCourts([besiktas], EMPTY_FILTERS, null);
    expect(plain[0]?.primarySurface).toBe('hard');
    const clay = rankCourts([besiktas], { ...EMPTY_FILTERS, surfaces: ['clay'] }, null);
    expect(clay[0]?.primarySurface).toBe('clay');
  });

  it('seçili filtre sayısı ve yardımcılar', () => {
    expect(countActiveFilters(EMPTY_FILTERS)).toBe(0);
    expect(
      countActiveFilters({ surfaces: ['hard', 'clay'], setting: 'outdoor', districts: [] }),
    ).toBe(2);
    expect(courtDistricts(all)).toEqual(['Beşiktaş', 'Kadıköy', 'Sarıyer']);
    expect(toggle(['a'], 'a')).toEqual([]);
    expect(toggle(['a'], 'b')).toEqual(['a', 'b']);
  });
});

describe('Kortlar ekranı', () => {
  const request = jest.fn(async () => null);
  const courtsState = (state: Partial<ReturnType<typeof useCourts>>) =>
    jest.mocked(useCourts).mockReturnValue({
      data: undefined,
      isPending: false,
      isError: false,
      isSuccess: true,
      refetch: jest.fn(),
      ...state,
    } as unknown as ReturnType<typeof useCourts>);

  beforeEach(() => {
    jest.mocked(useLocation).mockReturnValue({
      permission: 'undetermined',
      coords: null,
      locating: false,
      problem: null,
      request,
      openSettings: jest.fn(),
    });
  });

  it('yüklenirken iskelet gösterir', async () => {
    courtsState({ isPending: true, isSuccess: false });
    await render(<CourtsScreen />, { wrapper });
    expect(screen.getByTestId('courts-loading')).toBeTruthy();
  });

  it('haritayı açar, pine dokununca kort kartı çıkar', async () => {
    courtsState({ data: all });
    await render(<CourtsScreen />, { wrapper });
    expect(screen.getByText('İstanbul · 3 kort')).toBeTruthy();
    expect(screen.getByLabelText('Kort haritası')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('ÖRNEK Sarıyer, Sarıyer'), {
      stopPropagation: () => {},
    });
    expect(screen.getByText('İnceleniyor')).toBeTruthy();
  });

  it('liste görünümünde öne çıkan kart ve satırlar', async () => {
    courtsState({ data: all });
    await render(<CourtsScreen />, { wrapper });
    await fireEvent.press(screen.getByRole('tab', { name: 'Liste' }));
    expect(screen.getByText('ÖRNEK Beşiktaş')).toBeTruthy();
    expect(screen.getByText('ÖRNEK Kadıköy')).toBeTruthy();
    expect(screen.queryByLabelText('Kort haritası')).toBeNull();
    await fireEvent.press(screen.getByText('ÖRNEK Kadıköy'));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/court/[id]', params: { id: 'k' } });
  });

  it('"Bana yakın" konum izni ister; red edilince uyarı gösterir', async () => {
    courtsState({ data: all });
    const { rerender } = await render(<CourtsScreen />, { wrapper });
    await fireEvent.press(screen.getByRole('button', { name: 'Bana yakın' }));
    expect(request).toHaveBeenCalled();
    jest.mocked(useLocation).mockReturnValue({
      permission: 'blocked',
      coords: null,
      locating: false,
      problem: null,
      request,
      openSettings: jest.fn(),
    });
    await rerender(<CourtsScreen />);
    expect(screen.getByText('Konum izni kapalı, kortları ilçeye göre sıralıyoruz.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Ayarları aç' })).toBeTruthy();
  });

  it('şehirde kort yoksa boş durum', async () => {
    courtsState({ data: [] });
    await render(<CourtsScreen />, { wrapper });
    expect(screen.getByText('Burada henüz kort yok')).toBeTruthy();
  });

  it('hata olursa tekrar denenebilir', async () => {
    const refetch = jest.fn();
    courtsState({ isError: true, isSuccess: false, refetch });
    await render(<CourtsScreen />, { wrapper });
    await fireEvent.press(screen.getByRole('button', { name: 'Tekrar dene' }));
    expect(refetch).toHaveBeenCalled();
  });
});
