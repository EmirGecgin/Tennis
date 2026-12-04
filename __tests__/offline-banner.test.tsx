import { onlineManager } from '@tanstack/react-query';
import { act, render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { OfflineBanner } from '@/components/system/offline-banner';
import { isOnline } from '@/lib/network';

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 47, left: 0, right: 0, bottom: 34 },
};

describe('isOnline', () => {
  it('yalnızca açıkça bağlantı yoksa çevrimdışı sayar', () => {
    expect(isOnline({ isConnected: true, isInternetReachable: true })).toBe(true);
    // Açılışta erişilebilirlik henüz bilinmiyor: şerit yanıp sönmesin.
    expect(isOnline({ isConnected: true, isInternetReachable: null })).toBe(true);
    expect(isOnline({ isConnected: null, isInternetReachable: null })).toBe(true);
    expect(isOnline({ isConnected: false, isInternetReachable: null })).toBe(false);
    expect(isOnline({ isConnected: true, isInternetReachable: false })).toBe(false);
  });
});

describe('OfflineBanner', () => {
  afterEach(() => act(() => onlineManager.setOnline(true)));

  it('bağlantı gidince çıkar, gelince kaybolur', async () => {
    await render(
      <SafeAreaProvider initialMetrics={metrics}>
        <OfflineBanner />
      </SafeAreaProvider>,
    );
    expect(screen.queryByTestId('offline-banner')).toBeNull();

    await act(() => onlineManager.setOnline(false));
    expect(screen.getByText('İnternet yok. Bağlanınca kaldığın yerden devam eder.')).toBeTruthy();

    await act(() => onlineManager.setOnline(true));
    expect(screen.queryByTestId('offline-banner')).toBeNull();
  });
});
