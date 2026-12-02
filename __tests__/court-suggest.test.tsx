import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import SuggestCourtScreen from '@/../app/court/suggest';
import { useSuggestCourt } from '@/hooks/use-suggest-court';
import {
  courtSuggestionSchema,
  normalizePhone,
  normalizeWebsite,
  type CourtSuggestionValues,
} from '@/lib/validation/court';

jest.mock('expo-router', () => ({ router: { back: jest.fn(), push: jest.fn() } }));
jest.mock('@/api/courts', () => ({ PendingLimitError: class extends Error {} }));
jest.mock('@/hooks/use-session', () => ({ useUser: () => ({ id: 'kullanici' }) }));
jest.mock('@/hooks/use-profile', () => ({ useProfile: () => ({ data: { city: 'İstanbul' } }) }));
jest.mock('@/hooks/use-districts', () => ({
  useDistricts: () => ({
    data: [
      { city: 'İstanbul', name: 'Kadıköy' },
      { city: 'İstanbul', name: 'Beşiktaş' },
    ],
  }),
}));
jest.mock('@/hooks/use-location', () => ({
  useLocation: () => ({
    permission: 'undetermined',
    coords: null,
    locating: false,
    problem: null,
    request: jest.fn(async () => null),
    openSettings: jest.fn(),
  }),
}));
jest.mock('@/hooks/use-suggest-court', () => ({ useSuggestCourt: jest.fn() }));

const metrics = {
  frame: { x: 0, y: 0, width: 402, height: 874 },
  insets: { top: 62, left: 0, right: 0, bottom: 34 },
};
function wrapper({ children }: { children: ReactNode }) {
  return <SafeAreaProvider initialMetrics={metrics}>{children}</SafeAreaProvider>;
}

const valid: CourtSuggestionValues = {
  name: 'Moda Tenis',
  city: 'İstanbul',
  district: 'Kadıköy',
  location: { latitude: 40.98, longitude: 29.03 },
  surfaces: ['clay'],
  hasIndoor: false,
  hasOutdoor: true,
  phone: '',
  website: '',
  note: '',
};

describe('öneri doğrulaması', () => {
  it.each([
    ['0216 555 00 00', '+902165550000'],
    ['216 555 0000', '+902165550000'],
    ['+90 (216) 555-00-00', '+902165550000'],
    ['555 00 00', null],
    ['0216 555 00 00 1', null],
  ])('telefon %s → %s', (input, expected) => {
    expect(normalizePhone(input)).toBe(expected);
  });

  it.each([
    ['ornekkulup.com', 'https://ornekkulup.com'],
    ['https://www.ornek.com/tenis', 'https://www.ornek.com/tenis'],
    ['http://ornek.com', null],
    ['ornek', null],
  ])('web sitesi %s → %s', (input, expected) => {
    expect(normalizeWebsite(input)).toBe(expected);
  });

  it('geçerli öneri kabul edilir', () => {
    expect(courtSuggestionSchema.safeParse(valid).success).toBe(true);
  });

  it.each([
    [{ name: ' ' }, 'nameShort'],
    [{ district: '' }, 'districtRequired'],
    [{ location: null }, 'locationRequired'],
    [{ surfaces: [] }, 'surfaceRequired'],
    [{ hasOutdoor: false }, 'settingRequired'],
    [{ phone: '123' }, 'phoneInvalid'],
    [{ website: 'http://ornek.com' }, 'websiteInvalid'],
    [{ note: 'a'.repeat(501) }, 'noteLong'],
  ] as const)('%o → %s', (override, message) => {
    const result = courtSuggestionSchema.safeParse({ ...valid, ...override });
    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.message)).toContain(message);
  });
});

describe('Kort öner ekranı', () => {
  const mutate = jest.fn();
  const mutation = (state: object = {}) =>
    jest.mocked(useSuggestCourt).mockReturnValue({
      mutate,
      isPending: false,
      isSuccess: false,
      error: null,
      ...state,
    } as unknown as ReturnType<typeof useSuggestCourt>);

  beforeEach(() => {
    mutate.mockReset();
    mutation();
  });

  it('eksik formda gönderilmez, ilk hata görünür', async () => {
    await render(<SuggestCourtScreen />, { wrapper });
    await fireEvent.press(screen.getByRole('button', { name: 'Öneriyi gönder' }));
    expect(mutate).not.toHaveBeenCalled();
    expect(screen.getAllByText('Kortun adını yaz.').length).toBeGreaterThan(0);
  });

  it('doldurulan form normalleştirilmiş değerlerle gönderilir', async () => {
    await render(<SuggestCourtScreen />, { wrapper });
    await fireEvent.changeText(screen.getByLabelText('Kortun adı'), '  Moda Tenis ');
    await fireEvent.press(screen.getByText('İlçe seç'));
    await fireEvent.press(screen.getByText('Kadıköy'));
    // Kullanıcı haritaya dokunup kaydırır.
    const map = screen.getByLabelText('Konum');
    await fireEvent(map, 'touchStart');
    await fireEvent(map, 'regionChangeComplete', {
      latitude: 40.98,
      longitude: 29.03,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    });
    await fireEvent.press(screen.getByRole('button', { name: 'Toprak' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Açık' }));
    await fireEvent.changeText(screen.getByLabelText('Telefon (isteğe bağlı)'), '0216 555 00 00');
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Öneriyi gönder' }));
    });

    expect(mutate).toHaveBeenCalledTimes(1);
    expect(mutate.mock.calls[0][0]).toMatchObject({
      name: 'Moda Tenis',
      city: 'İstanbul',
      district: 'Kadıköy',
      location: { latitude: 40.98, longitude: 29.03 },
      surfaces: ['clay'],
      hasOutdoor: true,
      phone: '0216 555 00 00',
    });
  });

  it('gönderilince teşekkür ekranı', async () => {
    mutation({ isSuccess: true });
    await render(<SuggestCourtScreen />, { wrapper });
    expect(screen.getByText('Top bizde!')).toBeTruthy();
  });
});
