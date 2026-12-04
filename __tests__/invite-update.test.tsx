import { fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Linking, Share } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import UpdateRequiredScreen from '@/../app/(update)/update-required';
import { InviteCard } from '@/components/profile/invite-card';
import { useAppConfig } from '@/hooks/use-app-config';
import { useMyInvite } from '@/hooks/use-invite';
import tr from '@/i18n/tr.json';
import { isValidInviteCode, normalizeInviteCode } from '@/lib/invite';
import { isOlderVersion } from '@/lib/version';

jest.mock('@/hooks/use-invite', () => ({ useMyInvite: jest.fn() }));
jest.mock('@/hooks/use-app-config', () => ({ APP_VERSION: '0.1.0', useAppConfig: jest.fn() }));

const metrics = {
  frame: { x: 0, y: 0, width: 402, height: 874 },
  insets: { top: 62, left: 0, right: 0, bottom: 34 },
};
const wrapper = ({ children }: { children: ReactNode }) => (
  <SafeAreaProvider initialMetrics={metrics}>{children}</SafeAreaProvider>
);
const query = <T,>(data: T) => ({ data }) as never;
const config = (storeUrlIos: string | null) =>
  query({ minSupportedVersion: '0.2.0', storeUrlIos, storeUrlAndroid: null });

beforeEach(() => jest.clearAllMocks());

describe('sürüm karşılaştırma', () => {
  it('eski sürüm kilitlenir, eşit ya da yeni sürüm açık kalır', () => {
    expect(isOlderVersion('0.1.0', '0.2.0')).toBe(true);
    expect(isOlderVersion('0.9.9', '0.10.0')).toBe(true);
    expect(isOlderVersion('1.0', '1.0.1')).toBe(true);
    expect(isOlderVersion('0.2.0', '0.2.0')).toBe(false);
    expect(isOlderVersion('1.0.0', '0.9.0')).toBe(false);
  });

  it('okunamayan sürüm kimseyi kilitlemez', () => {
    expect(isOlderVersion(null, '1.0.0')).toBe(false);
    expect(isOlderVersion('0.1.0', null)).toBe(false);
    expect(isOlderVersion('0.1.0', '1.0.0-beta')).toBe(false);
  });
});

describe('davet kodu biçimi', () => {
  it('boş ya da 6 geçerli karakter kabul edilir', () => {
    expect(isValidInviteCode('')).toBe(true);
    expect(isValidInviteCode(' k7px2m ')).toBe(true);
    expect(normalizeInviteCode(' k7px2m ')).toBe('K7PX2M');
    expect(isValidInviteCode('K7PX2')).toBe(false);
    expect(isValidInviteCode('K0PX2M')).toBe(false);
  });
});

describe('Davet kartı', () => {
  it('kodu ve katılan sayısını gösterir; mağaza bağlantısıyla paylaşır', async () => {
    const share = jest
      .spyOn(Share, 'share')
      .mockResolvedValue({ action: 'sharedAction', activityType: undefined });
    jest.mocked(useMyInvite).mockReturnValue(query({ code: 'K7PX2M', invitedCount: 2 }));
    jest.mocked(useAppConfig).mockReturnValue(config('https://apps.apple.com/app/tenisle'));
    await render(<InviteCard userId="me" />, { wrapper });
    expect(screen.getByText('K7PX2M')).toBeTruthy();
    expect(screen.getByText('Kodunla 2 kişi katıldı')).toBeTruthy();
    await fireEvent.press(screen.getByText(tr.invite.share));
    expect(share).toHaveBeenCalledWith({
      message:
        "Tenisle'de tenis oynayalım! Katılırken davet kodumu gir: K7PX2M\nhttps://apps.apple.com/app/tenisle",
    });
  });

  it('mağaza adresi yoksa yalnızca kod paylaşılır; kimse katılmadıysa söyler', async () => {
    const share = jest
      .spyOn(Share, 'share')
      .mockResolvedValue({ action: 'sharedAction', activityType: undefined });
    jest.mocked(useMyInvite).mockReturnValue(query({ code: 'K7PX2M', invitedCount: 0 }));
    jest.mocked(useAppConfig).mockReturnValue(config(null));
    await render(<InviteCard userId="me" />, { wrapper });
    expect(screen.getByText(tr.invite.none)).toBeTruthy();
    await fireEvent.press(screen.getByText(tr.invite.share));
    expect(share).toHaveBeenCalledWith({
      message: "Tenisle'de tenis oynayalım! Katılırken davet kodumu gir: K7PX2M",
    });
  });

  it('kod okunamazsa kart gizlenir', async () => {
    jest.mocked(useMyInvite).mockReturnValue(query(undefined));
    jest.mocked(useAppConfig).mockReturnValue(config(null));
    await render(<InviteCard userId="me" />, { wrapper });
    expect(screen.queryByText(tr.invite.title)).toBeNull();
  });
});

describe('Güncelleme gerekli', () => {
  it('mağaza düğmesi bağlantıyı açar', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue();
    jest.mocked(useAppConfig).mockReturnValue(config('https://apps.apple.com/app/tenisle'));
    await render(<UpdateRequiredScreen />, { wrapper });
    expect(screen.getByText(tr.update.title)).toBeTruthy();
    expect(screen.getByText('Yüklü sürüm: 0.1.0')).toBeTruthy();
    await fireEvent.press(screen.getByText(tr.update.action));
    expect(open).toHaveBeenCalledWith('https://apps.apple.com/app/tenisle');
  });

  it('mağaza adresi yoksa düğme yok, mağazaya yönlendirir', async () => {
    jest.mocked(useAppConfig).mockReturnValue(config(null));
    await render(<UpdateRequiredScreen />, { wrapper });
    expect(screen.getByText(tr.update.bodyNoLink)).toBeTruthy();
    expect(screen.queryByText(tr.update.action)).toBeNull();
  });
});
