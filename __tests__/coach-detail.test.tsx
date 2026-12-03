import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import CoachDetailScreen from '@/../app/coach/[id]';
import tr from '@/i18n/tr.json';
import {
  useCoach,
  useRecordCoachView,
  useReviews,
  useStartCoachConversation,
} from '@/hooks/use-coaches';
import { ratingDistribution } from '@/lib/reviews';
import type { CoachDetail, CoachReview } from '@/types/domain';

const mockParams = { id: 'emre' };
let mockMe = 'zeynep';

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => mockParams,
}));
jest.mock('@/api/coaches', () => ({
  getGalleryUrl: (path: string) => `https://ornek/${path}`,
  CoachChatError: class CoachChatError extends Error {
    reason: string;
    constructor(mockReason: string) {
      super(mockReason);
      this.reason = mockReason;
    }
  },
}));
jest.mock('@/hooks/use-session', () => ({ useUser: () => ({ id: mockMe }) }));
jest.mock('@/hooks/use-avatar-url', () => ({ useAvatarUrl: () => null }));
jest.mock('@/components/safety/user-actions', () => ({ UserActions: () => null }));
jest.mock('@/hooks/use-coaches', () => ({
  useCoach: jest.fn(),
  useReviews: jest.fn(),
  useRecordCoachView: jest.fn(),
  useStartCoachConversation: jest.fn(),
}));

const metrics = {
  frame: { x: 0, y: 0, width: 402, height: 874 },
  insets: { top: 62, left: 0, right: 0, bottom: 34 },
};
function wrapper({ children }: { children: ReactNode }) {
  return <SafeAreaProvider initialMetrics={metrics}>{children}</SafeAreaProvider>;
}

const emre: CoachDetail = {
  user_id: 'emre',
  headline: 'Yetişkinlere sıfırdan tenis',
  description: 'Forehand, backhand ve servisin temellerini kuruyoruz.',
  price_min: 900,
  price_max: 1200,
  districts: ['Beşiktaş', 'Şişli'],
  certifications: [{ name: 'TTF 2. Kademe Antrenör', issuer: 'TTF', year: 2018 }],
  gallery: [],
  verification_status: 'verified',
  is_listed: true,
  is_featured_until: null,
  rating_avg: 4.5,
  rating_count: 4,
  created_at: '2026-11-01T00:00:00Z',
  profile: { full_name: 'Emre Doğan', avatar_url: null, city: 'İstanbul', self_level: 'pro' },
};

const review = (id: string, author: string, rating: number): CoachReview => ({
  id,
  author_id: author,
  rating,
  comment: `${author} yorumu`,
  created_at: '2026-11-20T10:00:00Z',
  updated_at: '2026-11-20T10:00:00Z',
  author: { full_name: `Yazar ${author}`, avatar_url: null },
});

const reviews = [
  review('r1', 'zeynep', 5),
  review('r2', 'deniz', 4),
  review('r3', 'ayse', 5),
  review('r4', 'mert', 4),
];

describe('Hoca detayı', () => {
  const startAsync = jest.fn();

  const setup = (
    data: CoachDetail | null | undefined,
    { start = {}, coachState = {} }: { start?: object; coachState?: object } = {},
  ) => {
    jest.mocked(useCoach).mockReturnValue({
      data,
      isPending: data === undefined,
      isError: false,
      refetch: jest.fn(),
      ...coachState,
    } as unknown as ReturnType<typeof useCoach>);
    jest.mocked(useReviews).mockReturnValue({
      data: reviews,
      isPending: false,
      isSuccess: true,
    } as unknown as ReturnType<typeof useReviews>);
    jest.mocked(useStartCoachConversation).mockReturnValue({
      mutateAsync: startAsync,
      isPending: false,
      error: null,
      ...start,
    } as unknown as ReturnType<typeof useStartCoachConversation>);
  };

  beforeEach(() => {
    mockMe = 'zeynep';
    startAsync.mockReset().mockResolvedValue('sohbet-1');
    jest.mocked(router.push).mockReset();
    jest.mocked(useRecordCoachView).mockReset();
  });

  it('yüklenirken iskelet', async () => {
    setup(undefined);
    await render(<CoachDetailScreen />, { wrapper });
    expect(screen.getByTestId('coach-loading')).toBeTruthy();
  });

  it('gizli ya da engelli hoca bulunamadı der', async () => {
    setup(null);
    await render(<CoachDetailScreen />, { wrapper });
    expect(screen.getByText(tr.coachDetail.notFound.title)).toBeTruthy();
  });

  it('ilanı, sertifikayı, ödeme notunu ve ilk 3 yorumu gösterir; görüntülenme yazar', async () => {
    setup(emre);
    await render(<CoachDetailScreen />, { wrapper });
    expect(screen.getByText('Emre Doğan')).toBeTruthy();
    expect(screen.getByText('₺900–1.200')).toBeTruthy();
    expect(screen.getByText('Beşiktaş, Şişli')).toBeTruthy();
    expect(screen.getByText('TTF 2. Kademe Antrenör')).toBeTruthy();
    expect(screen.getByText('TTF · 2018')).toBeTruthy();
    expect(screen.getByText(tr.coachDetail.paymentNote)).toBeTruthy();
    expect(screen.getByText('deniz yorumu')).toBeTruthy();
    expect(screen.queryByText('mert yorumu')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Tüm yorumları göster (4)' }));
    expect(screen.getByText('mert yorumu')).toBeTruthy();
    expect(useRecordCoachView).toHaveBeenLastCalledWith('emre', true);
  });

  it('deneme dersi isteği sohbeti açar', async () => {
    setup(emre);
    await render(<CoachDetailScreen />, { wrapper });
    await fireEvent.press(screen.getByRole('button', { name: tr.coachDetail.trial }));
    expect(startAsync).toHaveBeenCalledWith(true);
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/chat/[id]',
      params: { id: 'sohbet-1' },
    });
  });

  it('mesaj gönder deneme dersi mesajı eklemez', async () => {
    setup(emre);
    await render(<CoachDetailScreen />, { wrapper });
    await fireEvent.press(screen.getByRole('button', { name: tr.coachDetail.message }));
    expect(startAsync).toHaveBeenCalledWith(false);
  });

  it('sohbet açılamazsa nedenini söyler', async () => {
    const { CoachChatError } = jest.requireMock('@/api/coaches');
    setup(emre, { start: { error: new CoachChatError('blocked') } });
    await render(<CoachDetailScreen />, { wrapper });
    expect(screen.getByText(tr.coachDetail.chatErrors.blocked)).toBeTruthy();
  });

  it('başkasının yorumu şikâyet edilir, kendi yorumun edilmez', async () => {
    setup(emre);
    await render(<CoachDetailScreen />, { wrapper });
    expect(
      screen.queryByRole('button', { name: 'Yazar zeynep adlı kişinin yorumunu şikâyet et' }),
    ).toBeNull();
    await fireEvent.press(
      screen.getByRole('button', { name: 'Yazar deniz adlı kişinin yorumunu şikâyet et' }),
    );
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/report',
      params: { type: 'review', id: 'r2', userId: 'deniz', name: 'Yazar deniz' },
    });
  });

  it('hoca kendi ilanını görürken mesaj yerine düzenle, görüntülenme yazılmaz', async () => {
    mockMe = 'emre';
    setup(emre);
    await render(<CoachDetailScreen />, { wrapper });
    expect(screen.getByText(tr.coachDetail.ownNote)).toBeTruthy();
    expect(screen.queryByRole('button', { name: tr.coachDetail.trial })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: tr.coachDetail.editOwn }));
    expect(router.push).toHaveBeenCalledWith('/coach/edit');
    expect(useRecordCoachView).toHaveBeenLastCalledWith('emre', false);
  });

  it('kendi yorumu varsa düzenlemeye götürür', async () => {
    setup(emre);
    await render(<CoachDetailScreen />, { wrapper });
    await fireEvent.press(screen.getByRole('button', { name: tr.coachDetail.editReview }));
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/coach/review',
      params: { coach: 'emre' },
    });
  });

  it('puan dağılımı 5ten 1e', () => {
    expect(ratingDistribution([5, 4, 5, 1])).toEqual([
      { stars: 5, count: 2 },
      { stars: 4, count: 1 },
      { stars: 3, count: 0 },
      { stars: 2, count: 0 },
      { stars: 1, count: 1 },
    ]);
  });
});
