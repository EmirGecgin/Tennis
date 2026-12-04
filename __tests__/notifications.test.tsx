import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import NotificationSettingsScreen from '@/../app/notification-settings';
import NotificationsScreen from '@/../app/notifications';
import { badgeText } from '@/components/ui/icon-button';
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotificationPrefs,
  useNotifications,
  useSetNotificationPrefs,
} from '@/hooks/use-notifications';
import { usePushPermission } from '@/hooks/use-push';
import i18n from '@/lib/i18n';
import { notificationText, notificationTime } from '@/lib/notification-text';
import type { NotificationRow } from '@/types/domain';

jest.mock('expo-router', () => ({ router: { back: jest.fn(), push: jest.fn() } }));
jest.mock('@/hooks/use-session', () => ({ useUser: () => ({ id: 'me' }) }));
jest.mock('@/hooks/use-push', () => ({ usePushPermission: jest.fn() }));
jest.mock('@/hooks/use-notifications', () => ({
  useNotifications: jest.fn(),
  useMarkNotificationRead: jest.fn(),
  useMarkAllNotificationsRead: jest.fn(),
  useNotificationPrefs: jest.fn(),
  useSetNotificationPrefs: jest.fn(),
}));

const metrics = {
  frame: { x: 0, y: 0, width: 402, height: 874 },
  insets: { top: 62, left: 0, right: 0, bottom: 34 },
};
const wrapper = ({ children }: { children: ReactNode }) => (
  <SafeAreaProvider initialMetrics={metrics}>{children}</SafeAreaProvider>
);
const t = i18n.t;
const NOW = new Date('2026-12-12T15:00:00Z'); // İstanbul 18:00

const row = (overrides: Partial<NotificationRow>): NotificationRow => ({
  id: 'n1',
  kind: 'request_received',
  payload: {},
  read_at: null,
  created_at: '2026-12-12T14:50:00Z',
  ...overrides,
});

describe('notificationText', () => {
  it('teklif başlığı türe göre, gövde gönderen adıyla', () => {
    expect(
      notificationText('request_received', { name: 'Deniz', type: 'doubles_fourth' }, t, NOW),
    ).toEqual({
      title: 'Çiftlere 4. kişi aranıyor',
      body: 'Deniz sana teklif gönderdi. Saatlerden birini seç ya da geri çevir.',
    });
    expect(notificationText('request_received', {}, t, NOW).title).toBe('Maç teklifi');
  });

  it('kabul edilen teklif İstanbul saatiyle', () => {
    const { body } = notificationText(
      'request_accepted',
      { name: 'Deniz', time: '2026-12-13T15:00:00Z' },
      t,
      NOW,
    );
    expect(body).toBe('Deniz kabul etti: 13 Ara 18:00. Sohbet açıldı.');
  });

  it('mesaj: önizleme, yoksa fotoğraf; ad yoksa "Bir oyuncu"', () => {
    expect(notificationText('message', { preview: 'Selam' }, t, NOW)).toEqual({
      title: 'Bir oyuncu',
      body: 'Selam',
    });
    expect(notificationText('message', { name: 'Ece', image: true }, t, NOW).body).toBe(
      'Fotoğraf gönderdi.',
    );
  });

  it('gelmedi bildirimi ayrı metin', () => {
    expect(notificationText('result_pending', { name: 'Ece', no_show: true }, t, NOW).title).toBe(
      'Gelmediğin bildirildi',
    );
  });

  it('maç hatırlatması kort adıyla', () => {
    expect(
      notificationText(
        'match_reminder',
        { name: 'Ece', court: 'Caddebostan', time: '2026-12-12T17:00:00Z' },
        t,
        NOW,
      ),
    ).toEqual({ title: 'Maçın 12 Ara 20:00', body: 'Rakibin Ece · Caddebostan' });
  });

  it('hoca doğrulaması iki sonuç', () => {
    expect(notificationText('coach_verification', { status: 'verified' }, t, NOW).title).toBe(
      'Hoca profilin doğrulandı',
    );
    expect(notificationText('coach_verification', { status: 'rejected' }, t, NOW).title).toBe(
      'Doğrulama onaylanmadı',
    );
  });
});

describe('notificationTime ve rozet', () => {
  it('dakika, saat, dün, tarih', () => {
    expect(notificationTime('2026-12-12T14:59:40Z', t, NOW)).toBe('Şimdi');
    expect(notificationTime('2026-12-12T14:48:00Z', t, NOW)).toBe('12 dk');
    expect(notificationTime('2026-12-12T09:30:00Z', t, NOW)).toBe('12:30');
    expect(notificationTime('2026-12-11T09:30:00Z', t, NOW)).toBe('Dün');
    expect(notificationTime('2026-12-05T09:30:00Z', t, NOW)).toBe('5 Ara');
  });

  it('rozet 9 üstünde "9+"', () => {
    expect(badgeText(3)).toBe('3');
    expect(badgeText(12)).toBe('9+');
  });
});

describe('Bildirim merkezi', () => {
  const markRead = jest.fn();
  const markAll = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    jest
      .mocked(useMarkNotificationRead)
      .mockReturnValue({ mutate: markRead } as unknown as ReturnType<
        typeof useMarkNotificationRead
      >);
    jest
      .mocked(useMarkAllNotificationsRead)
      .mockReturnValue({ mutate: markAll } as unknown as ReturnType<
        typeof useMarkAllNotificationsRead
      >);
  });

  const withRows = (data: NotificationRow[]) =>
    jest.mocked(useNotifications).mockReturnValue({
      data,
      isPending: false,
      isError: false,
      isRefetching: false,
      refetch: jest.fn(),
    } as unknown as ReturnType<typeof useNotifications>);

  it('boşsa açıklama gösterir, "tümünü okundu say" görünmez', async () => {
    withRows([]);
    await render(<NotificationsScreen />, { wrapper });
    expect(screen.getByText('Henüz bildirim yok')).toBeTruthy();
    expect(screen.queryByText('Tümünü okundu say')).toBeNull();
  });

  it('okunmamışa dokununca okundu sayılır ve teklif açılır', async () => {
    withRows([
      row({ id: 'n1', payload: { name: 'Deniz', type: 'singles', request_id: 'r1' } }),
      row({ id: 'n2', kind: 'message', read_at: '2026-12-12T14:55:00Z', payload: {} }),
    ]);
    await render(<NotificationsScreen />, { wrapper });
    await fireEvent.press(screen.getByRole('button', { name: /^Okunmadı, Tekler maçı teklifi/ }));
    expect(markRead).toHaveBeenCalledWith('n1');
    expect(router.push).toHaveBeenCalledWith({ pathname: '/request/[id]', params: { id: 'r1' } });
  });

  it('okunmuş satır yeniden işaretlenmez; hedefi yoksa yerinde kalır', async () => {
    withRows([row({ id: 'n2', kind: 'message', read_at: '2026-12-12T14:55:00Z' })]);
    await render(<NotificationsScreen />, { wrapper });
    await fireEvent.press(screen.getByRole('button', { name: /^Bir oyuncu/ }));
    expect(markRead).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
  });

  it('tümünü okundu say', async () => {
    withRows([row({})]);
    await render(<NotificationsScreen />, { wrapper });
    await fireEvent.press(screen.getByRole('button', { name: 'Tümünü okundu say' }));
    expect(markAll).toHaveBeenCalled();
  });
});

describe('Bildirim tercihleri', () => {
  const save = jest.fn();
  const request = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    jest.mocked(useNotificationPrefs).mockReturnValue({
      data: { requests: true, messages: true, matches: true, coach: true },
      isPending: false,
      isError: false,
    } as unknown as ReturnType<typeof useNotificationPrefs>);
    jest.mocked(useSetNotificationPrefs).mockReturnValue({
      mutate: save,
      isError: false,
    } as unknown as ReturnType<typeof useSetNotificationPrefs>);
  });

  it('kategori kapatılınca dördü birlikte kaydedilir', async () => {
    jest.mocked(usePushPermission).mockReturnValue({ permission: 'granted', request });
    await render(<NotificationSettingsScreen />, { wrapper });
    expect(screen.queryByText('Bildirimler henüz açık değil')).toBeNull();
    await fireEvent(screen.getByRole('switch', { name: 'Mesajlar' }), 'accessibilityAction', {
      nativeEvent: { actionName: 'activate' },
    });
    expect(save).toHaveBeenCalledWith({
      requests: true,
      messages: false,
      matches: true,
      coach: true,
    });
  });

  it('izin sorulmadıysa sistem penceresini açtırır', async () => {
    jest.mocked(usePushPermission).mockReturnValue({ permission: 'undetermined', request });
    await render(<NotificationSettingsScreen />, { wrapper });
    await fireEvent.press(screen.getByRole('button', { name: 'Bildirimleri aç' }));
    expect(request).toHaveBeenCalled();
  });

  it('izin kapalıysa telefon ayarlarına yönlendirir', async () => {
    jest.mocked(usePushPermission).mockReturnValue({ permission: 'denied', request });
    await render(<NotificationSettingsScreen />, { wrapper });
    expect(screen.getByText('Telefonun bildirimlere kapalı')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Telefon ayarlarını aç' })).toBeTruthy();
  });
});
