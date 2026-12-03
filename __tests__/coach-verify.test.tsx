import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import CoachVerifyScreen from '@/../app/coach/verify';
import tr from '@/i18n/tr.json';
import { useCoachProfile, useRequestVerification } from '@/hooks/use-coaches';
import type { CoachProfileRow } from '@/types/domain';

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: jest.fn(), replace: jest.fn() },
}));
jest.mock('@/api/coaches', () => ({
  VerificationError: class VerificationError extends Error {
    reason: string;
    constructor(mockReason: string) {
      super(mockReason);
      this.reason = mockReason;
    }
  },
}));
jest.mock('@/hooks/use-session', () => ({ useUser: () => ({ id: 'hoca' }) }));
jest.mock('@/hooks/use-coaches', () => ({
  useCoachProfile: jest.fn(),
  useRequestVerification: jest.fn(),
}));

const metrics = {
  frame: { x: 0, y: 0, width: 402, height: 874 },
  insets: { top: 62, left: 0, right: 0, bottom: 34 },
};
function wrapper({ children }: { children: ReactNode }) {
  return <SafeAreaProvider initialMetrics={metrics}>{children}</SafeAreaProvider>;
}

const coach = (status: CoachProfileRow['verification_status'], note: string | null = null) =>
  ({ user_id: 'hoca', verification_status: status, verification_note: note }) as CoachProfileRow;

describe('Doğrulama ekranı', () => {
  const requestAsync = jest.fn();

  const setup = (
    status: CoachProfileRow['verification_status'] | null,
    requestState: object = {},
  ) => {
    jest.mocked(useCoachProfile).mockReturnValue({
      data:
        status === null
          ? null
          : coach(status, status === 'rejected' ? 'Kulüp bilgisi doğrulanamadı' : null),
      isError: false,
    } as unknown as ReturnType<typeof useCoachProfile>);
    jest.mocked(useRequestVerification).mockReturnValue({
      mutateAsync: requestAsync,
      isPending: false,
      error: null,
      ...requestState,
    } as unknown as ReturnType<typeof useRequestVerification>);
  };

  beforeEach(() => {
    requestAsync.mockReset().mockResolvedValue(undefined);
    jest.mocked(router.push).mockReset();
  });

  it('hoca profili yoksa önce profil açtırır', async () => {
    setup(null);
    await render(<CoachVerifyScreen />, { wrapper });
    expect(screen.getByText(tr.coachVerify.noProfileTitle)).toBeTruthy();
  });

  it('belge ya da kimlik istemeden talep gönderir', async () => {
    setup('none');
    await render(<CoachVerifyScreen />, { wrapper });
    expect(screen.getByText(tr.coachVerify.introTitle)).toBeTruthy();
    expect(tr.coachVerify.how).toContain('Belge ya da kimlik istemiyoruz');
    await fireEvent.press(screen.getByRole('button', { name: tr.coachVerify.request }));
    expect(requestAsync).toHaveBeenCalled();
  });

  it('bilgileri düzenlemek için profil formuna götürür', async () => {
    setup('none');
    await render(<CoachVerifyScreen />, { wrapper });
    await fireEvent.press(screen.getByRole('button', { name: tr.coachVerify.editProfile }));
    expect(router.push).toHaveBeenCalledWith('/coach/edit');
  });

  it('incelenirken talep düğmesi yok', async () => {
    setup('pending');
    await render(<CoachVerifyScreen />, { wrapper });
    expect(screen.getByText(tr.coachVerify.pendingTitle)).toBeTruthy();
    expect(screen.queryByRole('button', { name: tr.coachVerify.request })).toBeNull();
  });

  it('doğrulanınca yalnızca durumu gösterir', async () => {
    setup('verified');
    await render(<CoachVerifyScreen />, { wrapper });
    expect(screen.getByText(tr.coachVerify.verifiedTitle)).toBeTruthy();
    expect(screen.queryByRole('button', { name: tr.coachVerify.request })).toBeNull();
    expect(screen.queryByRole('button', { name: tr.coachVerify.editProfile })).toBeNull();
  });

  it('reddedilince notu gösterir ve yeniden istetir', async () => {
    setup('rejected');
    await render(<CoachVerifyScreen />, { wrapper });
    expect(screen.getByText('Kulüp bilgisi doğrulanamadı')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: tr.coachVerify.requestAgain }));
    expect(requestAsync).toHaveBeenCalled();
  });

  it('sunucu hatasını anlaşılır metne çevirir', async () => {
    const { VerificationError } = jest.requireMock('@/api/coaches');
    setup('none', { error: new VerificationError('alreadyPending') });
    await render(<CoachVerifyScreen />, { wrapper });
    expect(screen.getByText(tr.coachVerify.errors.alreadyPending)).toBeTruthy();
  });
});
