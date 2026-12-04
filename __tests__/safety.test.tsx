import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import BlockedScreen from '@/../app/blocked';
import ReportScreen from '@/../app/report';
import { useBlockedUsers, useBlockUser, useReport, useUnblockUser } from '@/hooks/use-safety';

const params = {
  current: { type: 'user', id: 'z', name: 'Zeynep Aksoy' } as Record<string, string>,
};
jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: jest.fn() },
  useLocalSearchParams: () => params.current,
}));
jest.mock('@/hooks/use-avatar-url', () => ({ useAvatarUrl: () => null }));
jest.mock('@/hooks/use-safety', () => ({
  useReport: jest.fn(),
  useBlockUser: jest.fn(),
  useUnblockUser: jest.fn(),
  useBlockedUsers: jest.fn(),
}));
jest.mock('@/api/safety', () => ({
  REPORT_DETAILS_MAX: 500,
  REPORT_REASONS: ['harassment', 'fake_profile', 'no_show', 'inappropriate_photo', 'spam', 'other'],
  ReportError: class extends Error {},
}));

const metrics = {
  frame: { x: 0, y: 0, width: 402, height: 874 },
  insets: { top: 62, left: 0, right: 0, bottom: 34 },
};
const wrapper = ({ children }: { children: ReactNode }) => (
  <SafeAreaProvider initialMetrics={metrics}>{children}</SafeAreaProvider>
);

const reportMutate = jest.fn();
const blockMutate = jest.fn();
const unblockMutate = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
  params.current = { type: 'user', id: 'z', name: 'Zeynep Aksoy' };
  jest.mocked(useReport).mockReturnValue({
    mutate: reportMutate,
    isPending: false,
    isSuccess: false,
    error: null,
  } as unknown as ReturnType<typeof useReport>);
  jest
    .mocked(useBlockUser)
    .mockReturnValue({ mutate: blockMutate } as unknown as ReturnType<typeof useBlockUser>);
  jest.mocked(useUnblockUser).mockReturnValue({
    mutate: unblockMutate,
    isPending: false,
  } as unknown as ReturnType<typeof useUnblockUser>);
});

describe('Şikâyet ekranı', () => {
  it('neden seçilmeden gönderilmez', async () => {
    await render(<ReportScreen />, { wrapper });
    await fireEvent.press(screen.getByRole('button', { name: 'Şikâyeti gönder' }));
    expect(reportMutate).not.toHaveBeenCalled();
    expect(screen.getByText('Bir neden seç.')).toBeTruthy();
  });

  it('"Diğer" açıklama ister', async () => {
    await render(<ReportScreen />, { wrapper });
    await fireEvent.press(screen.getByRole('button', { name: 'Diğer' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Şikâyeti gönder' }));
    expect(reportMutate).not.toHaveBeenCalled();
    expect(screen.getByText(/birkaç kelimeyle/)).toBeTruthy();
  });

  it('kişi şikâyeti gönderilir, istenirse engellenir', async () => {
    reportMutate.mockImplementation((_input, options) => options.onSuccess());
    await render(<ReportScreen />, { wrapper });
    expect(screen.getByText('Zeynep Aksoy hakkında')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Taciz ya da hakaret' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Ayrıca engelle' }));
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Şikâyeti gönder' }));
    });
    expect(reportMutate.mock.calls[0][0]).toEqual({
      targetType: 'user',
      targetId: 'z',
      reason: 'harassment',
      details: '',
    });
    expect(blockMutate).toHaveBeenCalledWith('z');
  });

  it('mesaj şikâyetinde engel mesajın sahibine uygulanır', async () => {
    params.current = { type: 'message', id: 'm1', userId: 'z', name: 'Zeynep Aksoy' };
    reportMutate.mockImplementation((_input, options) => options.onSuccess());
    await render(<ReportScreen />, { wrapper });
    await fireEvent.press(screen.getByRole('button', { name: 'Spam' }));
    await fireEvent.press(screen.getByRole('button', { name: 'Ayrıca engelle' }));
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Şikâyeti gönder' }));
    });
    expect(reportMutate.mock.calls[0][0]).toMatchObject({ targetType: 'message', targetId: 'm1' });
    expect(blockMutate).toHaveBeenCalledWith('z');
  });
});

describe('Engellenenler', () => {
  it('liste ve engeli kaldırma', async () => {
    jest.mocked(useBlockedUsers).mockReturnValue({
      isPending: false,
      data: [{ user_id: 'b', full_name: 'Kerem Test', avatar_url: null, blocked_at: '2026-12-02' }],
    } as unknown as ReturnType<typeof useBlockedUsers>);
    await render(<BlockedScreen />, { wrapper });
    await fireEvent.press(screen.getByRole('button', { name: 'Engeli kaldır' }));
    expect(unblockMutate).toHaveBeenCalledWith('b');
  });

  it('boşsa açıklama', async () => {
    jest.mocked(useBlockedUsers).mockReturnValue({
      isPending: false,
      data: [],
    } as unknown as ReturnType<typeof useBlockedUsers>);
    await render(<BlockedScreen />, { wrapper });
    expect(screen.getByText('Engellediğin kimse yok')).toBeTruthy();
  });

  it('okunamazsa "boş" demez, tekrar denetir', async () => {
    const refetch = jest.fn();
    jest.mocked(useBlockedUsers).mockReturnValue({
      isPending: false,
      isError: true,
      data: undefined,
      refetch,
    } as unknown as ReturnType<typeof useBlockedUsers>);
    await render(<BlockedScreen />, { wrapper });
    expect(screen.queryByText('Engellediğin kimse yok')).toBeNull();
    expect(screen.getByText('Yüklenemedi')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Tekrar dene' }));
    expect(refetch).toHaveBeenCalled();
  });
});
