import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Linking } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import CourtDetailScreen from '@/../app/court/[id]';
import { useCourt } from '@/hooks/use-court';
import { directionsUrl, displayHost, formatPhone, phoneUrl } from '@/lib/directions';
import type { CourtSummary } from '@/types/domain';

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => ({ id: 'k' }),
}));
jest.mock('@/hooks/use-court', () => ({ useCourt: jest.fn() }));
jest.mock('@/api/courts', () => ({
  getCourtPhotoUrl: (path: string) => `https://ornek.test/${path}`,
}));

const metrics = {
  frame: { x: 0, y: 0, width: 402, height: 874 },
  insets: { top: 62, left: 0, right: 0, bottom: 34 },
};
function wrapper({ children }: { children: ReactNode }) {
  return <SafeAreaProvider initialMetrics={metrics}>{children}</SafeAreaProvider>;
}

const court: CourtSummary = {
  id: 'k',
  name: 'ÖRNEK Kort',
  address: 'ÖRNEK Sokak No: 1',
  city: 'İstanbul',
  district: 'Kadıköy',
  lat: 40.99,
  lng: 29.03,
  surfaces: ['hard', 'clay'],
  has_indoor: true,
  has_outdoor: true,
  court_count: 4,
  phone: '+902165550000',
  website: 'https://www.ornek.test/tenis',
  photos: [],
  is_verified: true,
};

const courtState = (state: Partial<ReturnType<typeof useCourt>>) =>
  jest.mocked(useCourt).mockReturnValue({
    data: undefined,
    isPending: false,
    isError: false,
    refetch: jest.fn(),
    ...state,
  } as unknown as ReturnType<typeof useCourt>);

describe('bağlantı yardımcıları', () => {
  it("iOS'ta Apple Maps, Android'de Google Maps yol tarifi", () => {
    expect(directionsUrl(court, 'ios')).toBe(
      'https://maps.apple.com/?daddr=40.99,29.03&q=%C3%96RNEK%20Kort',
    );
    expect(directionsUrl(court, 'android')).toBe(
      'https://www.google.com/maps/dir/?api=1&destination=40.99,29.03',
    );
  });

  it('telefon ve web sitesi biçimi', () => {
    expect(formatPhone('+902165550000')).toBe('+90 216 555 00 00');
    expect(formatPhone('12345')).toBe('12345');
    expect(phoneUrl('+902165550000')).toBe('tel:+902165550000');
    expect(displayHost('https://www.ornek.test/tenis')).toBe('ornek.test');
  });
});

describe('Kort detay ekranı', () => {
  beforeEach(() => jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined));

  it('bilgileri gösterir, yol tarifi ve arama bağlantısı açar', async () => {
    courtState({ data: court });
    await render(<CourtDetailScreen />, { wrapper });
    expect(screen.getByText('ÖRNEK Kort')).toBeTruthy();
    expect(screen.getByText('Kadıköy, İstanbul')).toBeTruthy();
    expect(screen.getByText('Açık ve kapalı')).toBeTruthy();
    expect(screen.getByText('4')).toBeTruthy();
    expect(screen.queryByText('İnceleniyor')).toBeNull();

    await fireEvent.press(screen.getByRole('button', { name: 'Yol tarifi' }));
    expect(Linking.openURL).toHaveBeenCalledWith(expect.stringContaining('40.99,29.03'));

    await fireEvent.press(screen.getByText('+90 216 555 00 00'));
    expect(Linking.openURL).toHaveBeenCalledWith('tel:+902165550000');
  });

  it('bilgi yoksa iletişim bölümü görünmez; öneri "İnceleniyor" der', async () => {
    courtState({
      data: { ...court, address: null, phone: null, website: null, is_verified: false },
    });
    await render(<CourtDetailScreen />, { wrapper });
    expect(screen.queryByText('İletişim')).toBeNull();
    expect(screen.getByText('İnceleniyor')).toBeTruthy();
  });

  it('kort bulunamazsa boş durum', async () => {
    courtState({ data: null });
    await render(<CourtDetailScreen />, { wrapper });
    expect(screen.getByText('Kort bulunamadı')).toBeTruthy();
  });

  it('yüklenirken iskelet', async () => {
    courtState({ isPending: true });
    await render(<CourtDetailScreen />, { wrapper });
    expect(screen.getByTestId('court-loading')).toBeTruthy();
  });
});
