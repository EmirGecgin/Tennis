import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import ReviewScreen from '@/../app/coach/review';
import tr from '@/i18n/tr.json';
import {
  useCanReview,
  useCoach,
  useDeleteReview,
  useReviews,
  useSaveReview,
  useStartCoachConversation,
} from '@/hooks/use-coaches';
import { parseReviewForm } from '@/lib/validation/review';
import type { CoachReview } from '@/types/domain';

let mockMe = 'zeynep';

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: () => ({ coach: 'emre' }),
}));
jest.mock('@/api/reviews', () => ({
  ReviewError: class ReviewError extends Error {
    reason: string;
    constructor(mockReason: string) {
      super(mockReason);
      this.reason = mockReason;
    }
  },
}));
jest.mock('@/hooks/use-session', () => ({ useUser: () => ({ id: mockMe }) }));
jest.mock('@/hooks/use-coaches', () => ({
  useCoach: jest.fn(),
  useReviews: jest.fn(),
  useCanReview: jest.fn(),
  useSaveReview: jest.fn(),
  useDeleteReview: jest.fn(),
  useStartCoachConversation: jest.fn(),
}));

const metrics = {
  frame: { x: 0, y: 0, width: 402, height: 874 },
  insets: { top: 62, left: 0, right: 0, bottom: 34 },
};
function wrapper({ children }: { children: ReactNode }) {
  return (
    <SafeAreaProvider initialMetrics={metrics}>
      <BottomSheetModalProvider>{children}</BottomSheetModalProvider>
    </SafeAreaProvider>
  );
}

const mine: CoachReview = {
  id: 'r1',
  author_id: 'zeynep',
  rating: 4,
  comment: 'Sabırlı hoca',
  created_at: '2026-11-20T10:00:00Z',
  updated_at: '2026-11-20T10:00:00Z',
  author: { full_name: 'Zeynep Aksoy', avatar_url: null },
};

describe('Yorum ekranı', () => {
  const saveAsync = jest.fn();
  const startAsync = jest.fn();

  const setup = ({
    canReview = true,
    reviews = [] as CoachReview[],
    save = {},
  }: { canReview?: boolean; reviews?: CoachReview[]; save?: object } = {}) => {
    jest.mocked(useCoach).mockReturnValue({
      data: { user_id: 'emre', profile: { full_name: 'Emre Doğan' } },
      isPending: false,
      isError: false,
    } as unknown as ReturnType<typeof useCoach>);
    jest.mocked(useReviews).mockReturnValue({
      data: reviews,
      isPending: false,
      isError: false,
    } as unknown as ReturnType<typeof useReviews>);
    jest.mocked(useCanReview).mockReturnValue({
      data: canReview,
      isPending: false,
      isError: false,
    } as unknown as ReturnType<typeof useCanReview>);
    jest.mocked(useSaveReview).mockReturnValue({
      mutateAsync: saveAsync,
      isPending: false,
      error: null,
      ...save,
    } as unknown as ReturnType<typeof useSaveReview>);
    jest.mocked(useDeleteReview).mockReturnValue({
      mutateAsync: jest.fn(),
      reset: jest.fn(),
      isPending: false,
      isError: false,
    } as unknown as ReturnType<typeof useDeleteReview>);
    jest.mocked(useStartCoachConversation).mockReturnValue({
      mutateAsync: startAsync,
      isError: false,
    } as unknown as ReturnType<typeof useStartCoachConversation>);
  };

  beforeEach(() => {
    mockMe = 'zeynep';
    saveAsync.mockReset().mockResolvedValue(undefined);
    startAsync.mockReset().mockResolvedValue('sohbet-1');
    jest.mocked(router.back).mockReset();
    jest.mocked(router.replace).mockReset();
  });

  it('kural karşılanmıyorsa nedenini söyler ve sohbete götürür', async () => {
    setup({ canReview: false });
    await render(<ReviewScreen />, { wrapper });
    expect(screen.getByText(tr.review.notAllowedTitle)).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: tr.coachDetail.message }));
    expect(startAsync).toHaveBeenCalledWith(false);
    expect(router.replace).toHaveBeenCalledWith({
      pathname: '/chat/[id]',
      params: { id: 'sohbet-1' },
    });
  });

  it('hoca kendine yorum yazamaz', async () => {
    mockMe = 'emre';
    setup();
    await render(<ReviewScreen />, { wrapper });
    expect(screen.getByText(tr.review.ownTitle)).toBeTruthy();
  });

  it('puan seçilmeden gönderilmez', async () => {
    setup();
    await render(<ReviewScreen />, { wrapper });
    await fireEvent.press(screen.getByRole('button', { name: tr.review.submit }));
    expect(screen.getByText(tr.review.errors.ratingRequired)).toBeTruthy();
    expect(saveAsync).not.toHaveBeenCalled();
  });

  it('yeni yorum yazılır, metin boşsa null gider', async () => {
    setup();
    await render(<ReviewScreen />, { wrapper });
    await fireEvent.press(screen.getByRole('button', { name: '5 yıldız' }));
    await fireEvent.press(screen.getByRole('button', { name: tr.review.submit }));
    expect(saveAsync).toHaveBeenCalledWith({
      existingId: null,
      input: { rating: 5, comment: null },
    });
    expect(router.back).toHaveBeenCalled();
  });

  it('yazılmış yorum kural değişse de düzenlenir ve silinebilir', async () => {
    setup({ canReview: false, reviews: [mine] });
    await render(<ReviewScreen />, { wrapper });
    expect(screen.getByDisplayValue('Sabırlı hoca')).toBeTruthy();
    expect(screen.getByRole('button', { name: tr.review.delete })).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: '2 yıldız' }));
    await fireEvent.press(screen.getByRole('button', { name: tr.review.update }));
    expect(saveAsync).toHaveBeenCalledWith({
      existingId: 'r1',
      input: { rating: 2, comment: 'Sabırlı hoca' },
    });
  });

  it('sunucu reddederse anlaşılır metin', async () => {
    const { ReviewError } = jest.requireMock('@/api/reviews');
    setup({ save: { error: new ReviewError('notAllowed') } });
    await render(<ReviewScreen />, { wrapper });
    expect(screen.getByText(tr.review.errors.notAllowed)).toBeTruthy();
  });
});

describe('Yorum formu kuralları', () => {
  it('puan 1–5, metin kırpılır ve 500 karakteri geçemez', () => {
    expect(parseReviewForm({ rating: 0, comment: '' })).toEqual({
      ok: false,
      error: 'ratingRequired',
    });
    expect(parseReviewForm({ rating: 4, comment: '  iyi  ' })).toEqual({
      ok: true,
      input: { rating: 4, comment: 'iyi' },
    });
    expect(parseReviewForm({ rating: 4, comment: 'a'.repeat(501) })).toEqual({
      ok: false,
      error: 'commentLong',
    });
  });
});
