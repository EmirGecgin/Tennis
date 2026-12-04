import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import FeedbackScreen from '@/../app/feedback';
import SuspendedScreen from '@/../app/(suspended)/suspended';
import { FeedbackError } from '@/api/support';
import tr from '@/i18n/tr.json';
import { useProfile } from '@/hooks/use-profile';
import { useMySuspension, useSendFeedback } from '@/hooks/use-support';

jest.mock('expo-router', () => ({ router: { back: jest.fn(), push: jest.fn() } }));
jest.mock('@/hooks/use-session', () => ({ useUser: () => ({ id: 'me' }) }));
const mockSignOut = jest.fn();
jest.mock('@/hooks/use-auth', () => ({
  useSignOut: () => ({ mutate: mockSignOut, isPending: false, error: null }),
}));
jest.mock('@/hooks/use-profile', () => ({ useProfile: jest.fn() }));
jest.mock('@/hooks/use-support', () => ({
  useMySuspension: jest.fn(),
  useSendFeedback: jest.fn(),
}));

const metrics = {
  frame: { x: 0, y: 0, width: 402, height: 874 },
  insets: { top: 62, left: 0, right: 0, bottom: 34 },
};
const wrapper = ({ children }: { children: ReactNode }) => (
  <SafeAreaProvider initialMetrics={metrics}>{children}</SafeAreaProvider>
);
const query = <T,>(data: T) => ({ data, refetch: jest.fn() }) as never;
const mutation = (overrides: object = {}) =>
  ({ mutate: jest.fn(), isPending: false, isSuccess: false, error: null, ...overrides }) as never;

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(useProfile).mockReturnValue(query({ suspended_until: '2026-12-12T15:00:00Z' }));
});

describe('Askı ekranı', () => {
  it('bitiş tarihini ve nedeni gösterir; bize yaz ve çıkış', async () => {
    jest
      .mocked(useMySuspension)
      .mockReturnValue(query({ until: '2026-12-12T15:00:00Z', reason: 'Mesajda hakaret' }));
    await render(<SuspendedScreen />, { wrapper });
    expect(screen.getByText(tr.suspended.title)).toBeTruthy();
    expect(
      screen.getByText('12 Ara 2026, 18:00 tarihine kadar uygulamayı kullanamazsın.'),
    ).toBeTruthy();
    expect(screen.getByText('Mesajda hakaret')).toBeTruthy();
    await fireEvent.press(screen.getByText(tr.suspended.contact));
    expect(router.push).toHaveBeenCalledWith('/feedback');
    await fireEvent.press(screen.getByText(tr.suspended.signOut));
    expect(mockSignOut).toHaveBeenCalled();
  });

  it('kalıcı askıda tarih yerine süresiz yazar', async () => {
    jest
      .mocked(useMySuspension)
      .mockReturnValue(query({ until: '2126-12-04T12:00:00Z', reason: null }));
    await render(<SuspendedScreen />, { wrapper });
    expect(screen.getByText(tr.suspended.permanent)).toBeTruthy();
    expect(screen.queryByText(tr.suspended.reason)).toBeNull();
  });
});

describe('Geri bildirim', () => {
  it('kısa mesajı göndermez', async () => {
    const send = mutation();
    jest.mocked(useSendFeedback).mockReturnValue(send);
    await render(<FeedbackScreen />, { wrapper });
    await fireEvent.changeText(screen.getByLabelText(tr.feedback.label), 'abc');
    await fireEvent.press(screen.getByText(tr.feedback.send));
    expect(screen.getByText(tr.feedback.errors.tooShort)).toBeTruthy();
    expect((send as unknown as { mutate: jest.Mock }).mutate).not.toHaveBeenCalled();
  });

  it('mesajı gönderir', async () => {
    const send = mutation();
    jest.mocked(useSendFeedback).mockReturnValue(send);
    await render(<FeedbackScreen />, { wrapper });
    await fireEvent.changeText(
      screen.getByLabelText(tr.feedback.label),
      'Kort listesi boş geliyor',
    );
    await fireEvent.press(screen.getByText(tr.feedback.send));
    expect((send as unknown as { mutate: jest.Mock }).mutate).toHaveBeenCalledWith(
      'Kort listesi boş geliyor',
      expect.anything(),
    );
  });

  it('günlük sınır ve teşekkür', async () => {
    jest
      .mocked(useSendFeedback)
      .mockReturnValue(mutation({ error: new FeedbackError('rateLimited') }));
    const { rerender } = await render(<FeedbackScreen />, { wrapper });
    expect(screen.getByText(tr.feedback.errors.rateLimited)).toBeTruthy();
    jest.mocked(useSendFeedback).mockReturnValue(mutation({ isSuccess: true }));
    await rerender(<FeedbackScreen />);
    expect(screen.getByText(tr.feedback.done.title)).toBeTruthy();
  });
});
