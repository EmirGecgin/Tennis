import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import AdminScreen from '@/../app/admin/index';
import AdminReportScreen from '@/../app/admin/report/[id]';
import AdminReportsScreen from '@/../app/admin/reports';
import AdminUserScreen from '@/../app/admin/user/[id]';
import SettingsScreen from '@/../app/settings';
import type { AdminReport, AdminUser } from '@/api/admin';
import tr from '@/i18n/tr.json';
import {
  useAdminCounts,
  useAdminReports,
  useAdminUsers,
  useResolveReport,
  useSetCoachHidden,
  useSuspendUser,
  useUnsuspendUser,
} from '@/hooks/use-admin';
import { useProfile } from '@/hooks/use-profile';
import { formatDateTime, isPermanentSuspension, isSuspended, suspensionEnd } from '@/lib/admin';
import i18n from '@/lib/i18n';

let mockParams: Record<string, string> = {};

jest.mock('expo-router', () => ({
  router: { back: jest.fn(), push: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: () => mockParams,
}));
jest.mock('@/hooks/use-session', () => ({ useUser: () => ({ id: 'me', email: 'me@test.local' }) }));
jest.mock('@/hooks/use-avatar-url', () => ({ useAvatarUrl: () => null }));
// Ayarlar'daki geliştirici bölümü bağlantı durumunu sorgular; testte gerek yok.
jest.mock('@/components/system/connection-status', () => ({ ConnectionStatus: () => null }));
jest.mock('@/hooks/use-chat', () => ({ useMessageImageUrl: () => ({ data: undefined }) }));
jest.mock('@/hooks/use-profile', () => ({ useProfile: jest.fn() }));
jest.mock('@/hooks/use-auth', () => ({
  useSignOut: () => ({ mutate: jest.fn(), isPending: false, error: null }),
  useDeleteAccount: () => ({ mutate: jest.fn(), reset: jest.fn(), isPending: false, error: null }),
}));
jest.mock('@/hooks/use-admin', () => ({
  useAdminCounts: jest.fn(),
  useAdminReports: jest.fn(),
  useAdminUsers: jest.fn(),
  useResolveReport: jest.fn(),
  useSetCoachHidden: jest.fn(),
  useSuspendUser: jest.fn(),
  useUnsuspendUser: jest.fn(),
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

const query = <T,>(data: T) =>
  ({ data, isPending: false, isError: false, refetch: jest.fn() }) as never;
const mutation = (overrides: object = {}) =>
  ({
    mutate: jest.fn(),
    reset: jest.fn(),
    isPending: false,
    isError: false,
    ...overrides,
  }) as never;

const messageReport: AdminReport = {
  report_id: 'r1',
  target_type: 'message',
  target_id: 'm1',
  reason: 'harassment',
  details: null,
  status: 'open',
  created_at: '2026-12-04T09:00:00Z',
  reporter_id: 'a',
  reporter_name: 'Arda Kaya',
  target_user_id: 's',
  target_user_name: 'Selin Demir',
  target_text: 'Kaba bir mesaj',
  target_image: null,
  target_rating: null,
  target_removed: false,
  target_open_reports: 2,
  resolution_note: null,
  resolved_at: null,
};

const selin: AdminUser = {
  user_id: 's',
  full_name: 'Selin Demir',
  avatar_url: null,
  role: 'player',
  district: 'Şişli',
  elo: 1210,
  trust_score: 92,
  suspended_until: null,
  suspension_reason: null,
  open_reports: 1,
  created_at: '2026-11-01T10:00:00Z',
};

beforeEach(() => {
  jest.clearAllMocks();
  mockParams = {};
  jest.mocked(useResolveReport).mockReturnValue(mutation());
  jest.mocked(useSetCoachHidden).mockReturnValue(mutation());
  jest.mocked(useSuspendUser).mockReturnValue(mutation());
  jest.mocked(useUnsuspendUser).mockReturnValue(mutation());
});

describe('admin yardımcıları', () => {
  const now = new Date('2026-12-04T12:00:00Z');

  it('askı süresi seçimden hesaplanır; kalıcı uzak bir tarihtir', () => {
    expect(suspensionEnd('1d', now)).toBe('2026-12-05T12:00:00.000Z');
    expect(suspensionEnd('30d', now)).toBe('2027-01-03T12:00:00.000Z');
    const permanent = suspensionEnd('permanent', now);
    expect(permanent).toBe('2126-12-04T12:00:00.000Z');
    expect(isPermanentSuspension(permanent, now)).toBe(true);
    expect(isPermanentSuspension(suspensionEnd('30d', now), now)).toBe(false);
  });

  it('geçmiş ya da boş askı aktif sayılır', () => {
    expect(isSuspended(null, now)).toBe(false);
    expect(isSuspended('2026-12-04T11:59:00Z', now)).toBe(false);
    expect(isSuspended('2026-12-04T12:01:00Z', now)).toBe(true);
  });

  it('tarih İstanbul saatiyle yazılır', () => {
    expect(formatDateTime('2026-12-12T15:00:00Z', i18n.t)).toBe('12 Ara 2026, 18:00');
  });
});

describe('Ayarlar', () => {
  it('Yönetim bölümü oyuncuya görünmez', async () => {
    jest.mocked(useProfile).mockReturnValue(query({ role: 'player' }));
    await render(<SettingsScreen />, { wrapper });
    expect(screen.queryByText(tr.settings.adminPanel)).toBeNull();
  });

  it('admin Yönetim paneline gider', async () => {
    jest.mocked(useProfile).mockReturnValue(query({ role: 'admin' }));
    await render(<SettingsScreen />, { wrapper });
    await fireEvent.press(screen.getByText(tr.settings.adminPanel));
    expect(router.push).toHaveBeenCalledWith('/admin');
  });
});

describe('Yönetim', () => {
  it('bekleyen işlerin sayısını gösterir', async () => {
    jest.mocked(useAdminCounts).mockReturnValue(
      query({
        open_reports: 3,
        pending_coaches: 0,
        pending_courts: 1,
        disputed_matches: 2,
        feedback_7d: 4,
      }),
    );
    await render(<AdminScreen />, { wrapper });
    expect(screen.getByLabelText('3 bekleyen')).toBeTruthy();
    expect(screen.getByLabelText('2 bekleyen')).toBeTruthy();
    expect(screen.queryByLabelText('0 bekleyen')).toBeNull();
    expect(screen.getByText('Son 7 günde 4')).toBeTruthy();
    await fireEvent.press(screen.getByText(tr.admin.sections.disputes));
    expect(router.push).toHaveBeenCalledWith('/admin/disputes');
  });

  it('şikâyet listesi hedefi, nedeni ve aynı hedefin şikâyet sayısını gösterir', async () => {
    jest.mocked(useAdminReports).mockReturnValue(query([messageReport]));
    await render(<AdminReportsScreen />, { wrapper });
    expect(screen.getByText('Mesaj · Taciz ya da hakaret')).toBeTruthy();
    expect(screen.getByLabelText('2 açık şikâyet')).toBeTruthy();
    await fireEvent.press(screen.getByText('Mesaj · Taciz ya da hakaret'));
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/admin/report/[id]',
      params: { id: 'r1', status: 'open' },
    });
  });

  it('boş şikâyet listesi', async () => {
    jest.mocked(useAdminReports).mockReturnValue(query([]));
    await render(<AdminReportsScreen />, { wrapper });
    expect(screen.getByText(tr.admin.reports.empty.title)).toBeTruthy();
  });
});

describe('Şikâyet ayrıntısı', () => {
  it('açık mesaj şikâyetinde içerik, kaldırma ve reddetme', async () => {
    mockParams = { id: 'r1', status: 'open' };
    jest.mocked(useAdminReports).mockReturnValue(query([messageReport]));
    await render(<AdminReportScreen />, { wrapper });
    expect(screen.getByText('Kaba bir mesaj')).toBeTruthy();
    expect(screen.getByText('Selin Demir')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: tr.admin.reports.remove.message }).length).toBe(1);
    expect(screen.getAllByRole('button', { name: tr.admin.reports.dismiss }).length).toBe(1);
    await fireEvent.press(screen.getByRole('button', { name: tr.admin.reports.manageUser }));
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/admin/user/[id]',
      params: { id: 's', q: 'Selin Demir' },
    });
  });

  it('kapanmış şikâyette işlem düğmesi yok, kopya ve not görünür', async () => {
    mockParams = { id: 'r1', status: 'actioned' };
    jest.mocked(useAdminReports).mockReturnValue(
      query([
        {
          ...messageReport,
          status: 'actioned',
          target_removed: true,
          resolution_note: 'Taciz',
          resolved_at: '2026-12-04T10:00:00Z',
        },
      ]),
    );
    await render(<AdminReportScreen />, { wrapper });
    expect(screen.queryByRole('button', { name: tr.admin.reports.dismiss })).toBeNull();
    expect(screen.getByText(tr.admin.reports.removed)).toBeTruthy();
    expect(screen.getByText('Taciz')).toBeTruthy();
  });

  it('kayıt listede yoksa açıklar', async () => {
    mockParams = { id: 'yok', status: 'open' };
    jest.mocked(useAdminReports).mockReturnValue(query([messageReport]));
    await render(<AdminReportScreen />, { wrapper });
    expect(screen.getByText(tr.admin.gone.title)).toBeTruthy();
  });
});

describe('Kullanıcı ayrıntısı', () => {
  it('aktif kullanıcı askıya alınabilir', async () => {
    mockParams = { id: 's', q: 'Selin' };
    jest.mocked(useAdminUsers).mockReturnValue(query([selin]));
    await render(<AdminUserScreen />, { wrapper });
    expect(screen.getByText('Elo 1210 · Güven 92')).toBeTruthy();
    expect(screen.getByText('1 açık şikâyet')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: tr.admin.users.suspend }).length).toBe(1);
    expect(screen.queryByRole('button', { name: tr.admin.users.unsuspend })).toBeNull();
  });

  it('askıdaki kullanıcının bitişi, nedeni ve askıyı kaldır', async () => {
    mockParams = { id: 's', q: 'Selin' };
    jest.mocked(useAdminUsers).mockReturnValue(
      query([
        {
          ...selin,
          suspended_until: '2999-01-01T00:00:00Z',
          suspension_reason: 'Mesajda taciz',
        },
      ]),
    );
    await render(<AdminUserScreen />, { wrapper });
    expect(screen.getByText(tr.admin.users.suspendedPermanent)).toBeTruthy();
    expect(screen.getByText('Mesajda taciz')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: tr.admin.users.unsuspend }).length).toBe(1);
  });

  it('admin askıya alınamaz', async () => {
    mockParams = { id: 's', q: 'Selin' };
    jest.mocked(useAdminUsers).mockReturnValue(query([{ ...selin, role: 'admin' }]));
    await render(<AdminUserScreen />, { wrapper });
    expect(screen.getByText(tr.admin.users.adminNote)).toBeTruthy();
    expect(screen.queryByRole('button', { name: tr.admin.users.suspend })).toBeNull();
  });
});
