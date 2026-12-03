import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import CoachVerifyScreen from '@/../app/coach/verify';
import tr from '@/i18n/tr.json';
import {
  useCoachDocs,
  useCoachProfile,
  useRemoveCoachDoc,
  useRequestVerification,
  useUploadCoachDoc,
} from '@/hooks/use-coaches';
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
  useCoachDocs: jest.fn(),
  useUploadCoachDoc: jest.fn(),
  useRemoveCoachDoc: jest.fn(),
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

const doc = { path: 'hoca/a.jpg', url: 'https://ornek/a.jpg' };

describe('Doğrulama ekranı', () => {
  const requestAsync = jest.fn();
  const removeDoc = jest.fn();

  const setup = (
    status: CoachProfileRow['verification_status'] | null,
    docs = [doc],
    requestState: object = {},
  ) => {
    jest.mocked(useCoachProfile).mockReturnValue({
      data:
        status === null ? null : coach(status, status === 'rejected' ? 'Belge okunmuyor' : null),
      isError: false,
    } as unknown as ReturnType<typeof useCoachProfile>);
    jest.mocked(useCoachDocs).mockReturnValue({
      data: docs,
      isError: false,
    } as unknown as ReturnType<typeof useCoachDocs>);
    jest.mocked(useUploadCoachDoc).mockReturnValue({
      mutateAsync: jest.fn(),
      error: null,
    } as unknown as ReturnType<typeof useUploadCoachDoc>);
    jest.mocked(useRemoveCoachDoc).mockReturnValue({
      mutate: removeDoc,
      error: null,
    } as unknown as ReturnType<typeof useRemoveCoachDoc>);
    jest.mocked(useRequestVerification).mockReturnValue({
      mutateAsync: requestAsync,
      isPending: false,
      error: null,
      ...requestState,
    } as unknown as ReturnType<typeof useRequestVerification>);
  };

  beforeEach(() => {
    requestAsync.mockReset().mockResolvedValue(undefined);
    removeDoc.mockReset();
  });

  it('hoca profili yoksa önce profil açtırır', async () => {
    setup(null);
    await render(<CoachVerifyScreen />, { wrapper });
    expect(screen.getByText(tr.coachVerify.noProfileTitle)).toBeTruthy();
  });

  it('rozetin isteğe bağlı olduğunu söyler; kimlik istemez', async () => {
    setup('none');
    await render(<CoachVerifyScreen />, { wrapper });
    expect(screen.getByText(tr.coachVerify.introTitle)).toBeTruthy();
    expect(tr.coachVerify.docsHint).toContain('Kimlik yükleme');
  });

  it('belge yoksa talep düğmesi kapalı', async () => {
    setup('none', []);
    await render(<CoachVerifyScreen />, { wrapper });
    await fireEvent.press(screen.getByRole('button', { name: tr.coachVerify.request }));
    expect(requestAsync).not.toHaveBeenCalled();
  });

  it('belge varsa talep gönderir ve belge silinebilir', async () => {
    setup('none');
    await render(<CoachVerifyScreen />, { wrapper });
    await fireEvent.press(screen.getByRole('button', { name: '1. belge: kaldır' }));
    expect(removeDoc).toHaveBeenCalledWith('hoca/a.jpg');
    await fireEvent.press(screen.getByRole('button', { name: tr.coachVerify.request }));
    expect(requestAsync).toHaveBeenCalled();
  });

  it('incelenirken belgeler kilitli, talep düğmesi yok', async () => {
    setup('pending');
    await render(<CoachVerifyScreen />, { wrapper });
    expect(screen.getByText(tr.coachVerify.pendingTitle)).toBeTruthy();
    expect(screen.queryByRole('button', { name: '1. belge: kaldır' })).toBeNull();
    expect(screen.queryByRole('button', { name: tr.coachVerify.request })).toBeNull();
  });

  it('reddedilince notu gösterir ve yeniden istetir', async () => {
    setup('rejected');
    await render(<CoachVerifyScreen />, { wrapper });
    expect(screen.getByText('Belge okunmuyor')).toBeTruthy();
    expect(screen.getByRole('button', { name: tr.coachVerify.requestAgain })).toBeTruthy();
  });

  it('sunucu hatasını anlaşılır metne çevirir', async () => {
    const { VerificationError } = jest.requireMock('@/api/coaches');
    setup('none', [doc], { error: new VerificationError('tooManyDocuments') });
    await render(<CoachVerifyScreen />, { wrapper });
    expect(screen.getByText(tr.coachVerify.errors.tooManyDocuments)).toBeTruthy();
  });
});
