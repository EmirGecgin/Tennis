import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import EditCoachScreen from '@/../app/coach/edit';
import tr from '@/i18n/tr.json';
import { useCoachProfile, useSaveCoachProfile } from '@/hooks/use-coaches';
import { useProfile } from '@/hooks/use-profile';
import { parseCertifications, toCoachFormValues } from '@/lib/coach-form';
import {
  COACH_ERROR_KEYS,
  coachFormSchema,
  parsePrice,
  toCoachInput,
  type CoachFormValues,
} from '@/lib/validation/coach';
import type { CoachProfileRow } from '@/types/domain';

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: jest.fn(), replace: jest.fn() },
}));
jest.mock('@/api/coaches', () => ({
  CoachProfileError: class extends Error {},
  getGalleryUrl: (path: string) => `https://ornek/${path}`,
}));
jest.mock('@/hooks/use-session', () => ({ useUser: () => ({ id: 'hoca' }) }));
jest.mock('@/hooks/use-profile', () => ({ useProfile: jest.fn() }));
jest.mock('@/hooks/use-coaches', () => ({
  useCoachProfile: jest.fn(),
  useSaveCoachProfile: jest.fn(),
}));
const DISTRICTS = [
  { city: 'İstanbul', name: 'Kadıköy' },
  { city: 'İstanbul', name: 'Beşiktaş' },
  { city: 'Ankara', name: 'Çankaya' },
];
jest.mock('@/hooks/use-districts', () => ({
  useDistricts: () => ({ data: DISTRICTS, isError: false }),
}));

const metrics = {
  frame: { x: 0, y: 0, width: 402, height: 874 },
  insets: { top: 62, left: 0, right: 0, bottom: 34 },
};
function wrapper({ children }: { children: ReactNode }) {
  return <SafeAreaProvider initialMetrics={metrics}>{children}</SafeAreaProvider>;
}

const valid: CoachFormValues = {
  headline: 'Toprak kortta yetişkin dersleri',
  description: 'On yıldır Kadıköy ve Beşiktaş kortlarında yetişkinlere ders veriyorum.',
  priceMin: '800',
  priceMax: '1.200',
  districts: ['Kadıköy'],
  certifications: [{ name: 'TTF 2. Kademe', issuer: 'TTF', year: '2019' }],
  isListed: true,
};

const stored: CoachProfileRow = {
  user_id: 'hoca',
  headline: 'Toprak kortta yetişkin dersleri',
  description: valid.description,
  price_min: 900,
  price_max: 900,
  districts: ['Kadıköy', 'Çankaya'],
  certifications: [{ name: 'TTF 2. Kademe', year: 2019 }, { bozuk: true }],
  gallery: ['hoca/a.jpg'],
  verification_status: 'none',
  verification_note: null,
  verification_requested_at: null,
  verified_at: null,
  is_listed: false,
  listed_until: null,
  is_featured_until: null,
  is_founding_coach: false,
  admin_hidden_at: null,
  rating_avg: 0,
  rating_count: 0,
  created_at: '2026-12-01T10:00:00Z',
  updated_at: '2026-12-01T10:00:00Z',
};

describe('hoca formu kuralları', () => {
  it.each([
    ['1.200', 1200],
    ['800 TL', 800],
    ['', null],
    ['abc', null],
    ['1234567', null],
  ])('fiyat %s → %s', (input, expected) => {
    expect(parsePrice(input)).toBe(expected);
  });

  it('geçerli formu kayda çevirir; boş alanları atar', () => {
    expect(
      toCoachInput({
        ...valid,
        districts: ['Kadıköy', 'Kadıköy'],
        certifications: [{ name: ' Kort Hakemi ', issuer: '', year: '' }],
      }),
    ).toEqual({
      headline: valid.headline,
      description: valid.description,
      priceMin: 800,
      priceMax: 1200,
      districts: ['Kadıköy'],
      certifications: [{ name: 'Kort Hakemi' }],
      isListed: true,
    });
  });

  it('üst fiyat boşsa tek fiyat sayılır', () => {
    const input = toCoachInput({ ...valid, priceMax: '' });
    expect([input.priceMin, input.priceMax]).toEqual([800, 800]);
  });

  it.each([
    [{ headline: 'Kısa' }, 'headlineShort'],
    [{ headline: 'a'.repeat(81) }, 'headlineLong'],
    [{ description: 'Kısa açıklama' }, 'descriptionShort'],
    [{ description: 'a'.repeat(1501) }, 'descriptionLong'],
    [{ priceMin: '' }, 'priceRequired'],
    [{ priceMin: '50' }, 'priceRange'],
    [{ priceMax: '25000' }, 'priceRange'],
    [{ priceMin: '1500', priceMax: '1000' }, 'priceOrder'],
    [{ districts: [] }, 'districtsRequired'],
    [{ districts: Array.from({ length: 11 }, (_, i) => `İlçe ${i}`) }, 'districtsTooMany'],
    [{ certifications: [{ name: 'a', issuer: '', year: '' }] }, 'certNameShort'],
    [{ certifications: [{ name: 'TTF', issuer: '', year: '19' }] }, 'certYearInvalid'],
    [{ certifications: [{ name: 'TTF', issuer: '', year: '2999' }] }, 'certYearInvalid'],
  ] as const)('%o → %s', (override, message) => {
    const result = coachFormSchema.safeParse({ ...valid, ...override });
    expect(result.success).toBe(false);
    const messages = result.error?.issues.map((issue) => issue.message);
    expect(messages).toContain(message);
  });

  it('her hata anahtarının metni var', () => {
    for (const key of COACH_ERROR_KEYS) {
      expect(tr.coachForm.errors[key]).toBeTruthy();
    }
  });

  it('kayıtlı profili forma çevirir; başka şehrin ilçesi ve bozuk sertifika düşer', () => {
    expect(parseCertifications(stored.certifications)).toEqual([
      { name: 'TTF 2. Kademe', year: 2019 },
    ]);
    expect(toCoachFormValues(stored, 'İstanbul', DISTRICTS)).toEqual({
      headline: stored.headline,
      description: stored.description,
      priceMin: '900',
      priceMax: '',
      districts: ['Kadıköy'],
      certifications: [{ name: 'TTF 2. Kademe', issuer: '', year: '2019' }],
      isListed: false,
    });
  });
});

describe('Hoca profili ekranı', () => {
  const mutateAsync = jest.fn();

  beforeEach(() => {
    mutateAsync.mockReset().mockResolvedValue(stored);
    jest.mocked(useProfile).mockReturnValue({
      data: { id: 'hoca', city: 'İstanbul', role: 'coach' },
    } as unknown as ReturnType<typeof useProfile>);
    jest.mocked(useCoachProfile).mockReturnValue({
      data: null,
      isError: false,
    } as unknown as ReturnType<typeof useCoachProfile>);
    jest.mocked(useSaveCoachProfile).mockReturnValue({
      mutateAsync,
      isPending: false,
      error: null,
    } as unknown as ReturnType<typeof useSaveCoachProfile>);
  });

  it('rolü oyuncu olana önce rolünü değiştirmesini söyler', async () => {
    jest.mocked(useProfile).mockReturnValue({
      data: { id: 'hoca', city: 'İstanbul', role: 'player' },
    } as unknown as ReturnType<typeof useProfile>);
    await render(<EditCoachScreen />, { wrapper });
    expect(screen.getByText(tr.coachForm.notCoachTitle)).toBeTruthy();
  });

  it('yüklenirken iskelet gösterir', async () => {
    jest.mocked(useCoachProfile).mockReturnValue({
      data: undefined,
      isError: false,
    } as unknown as ReturnType<typeof useCoachProfile>);
    await render(<EditCoachScreen />, { wrapper });
    expect(screen.getByLabelText(tr.common.loading)).toBeTruthy();
  });

  it('yüklenemezse tekrar denetir', async () => {
    jest.mocked(useCoachProfile).mockReturnValue({
      data: undefined,
      isError: true,
      refetch: jest.fn(),
    } as unknown as ReturnType<typeof useCoachProfile>);
    await render(<EditCoachScreen />, { wrapper });
    expect(screen.getByText(tr.coachForm.loadErrorTitle)).toBeTruthy();
  });

  it('boş formda yayınlanmaz, ilk hata görünür', async () => {
    await render(<EditCoachScreen />, { wrapper });
    await fireEvent.press(screen.getByRole('button', { name: tr.coachForm.publish }));
    expect(mutateAsync).not.toHaveBeenCalled();
    expect(screen.getAllByText(tr.coachForm.errors.headlineShort).length).toBeGreaterThan(0);
  });

  it('kayıtlı profili düzenleyip kaydeder; galeri sırası korunur', async () => {
    jest.mocked(useCoachProfile).mockReturnValue({
      data: stored,
      isError: false,
    } as unknown as ReturnType<typeof useCoachProfile>);
    await render(<EditCoachScreen />, { wrapper });
    await fireEvent.changeText(screen.getByLabelText(tr.coachForm.priceMax), '1500');
    await fireEvent.press(screen.getByRole('button', { name: tr.profile.save }));
    expect(mutateAsync).toHaveBeenCalledWith({
      values: expect.objectContaining({ priceMin: 900, priceMax: 1500, districts: ['Kadıköy'] }),
      gallery: [{ kind: 'stored', key: 'hoca/a.jpg', path: 'hoca/a.jpg' }],
    });
  });
});
