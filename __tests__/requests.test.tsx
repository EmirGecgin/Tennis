import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import MatchesScreen from '@/../app/(tabs)/matches';
import RequestDetailScreen from '@/../app/request/[id]';
import type { MatchRequest } from '@/api/requests';
import { formatProposedTime, levelRangeLabel } from '@/components/requests/format';
import { useRequest, useRequests, useRespondToRequest } from '@/hooks/use-requests';
import i18n from '@/lib/i18n';
import { effectiveStatus, groupRequests } from '@/lib/request-groups';
import { bookingDays, describeTime, slotOf, startTimes, toUtcIso } from '@/lib/time-slots';
import { levelRange, requestSchema } from '@/lib/validation/request';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: () => ({ id: 'r-in' }),
  useIsFocused: () => true,
}));
jest.mock('@/hooks/use-session', () => ({ useUser: () => ({ id: 'me' }) }));
jest.mock('@/hooks/use-avatar-url', () => ({ useAvatarUrl: () => null }));
jest.mock('@/hooks/use-requests', () => ({
  useRequests: jest.fn(),
  useRequest: jest.fn(),
  useRequestsRealtime: jest.fn(),
  useRespondToRequest: jest.fn(),
}));
jest.mock('@/api/requests', () => ({ RequestError: class extends Error {} }));
jest.mock('@/hooks/use-matches', () => ({
  useMatches: () => ({ data: [], isPending: false, isError: false, refetch: jest.fn() }),
  useMatchesRealtime: jest.fn(),
}));
jest.mock('@/hooks/use-chat', () => ({
  useConversationIdForRequest: () => ({ data: 'c1' }),
  useConversations: () => ({ data: [], isPending: false, isError: false }),
  useConversationsRealtime: jest.fn(),
}));

// 2026-12-02 Çarşamba, İstanbul 10:00.
const now = new Date('2026-12-02T07:00:00Z');

describe('saat yardımcıları', () => {
  it("İstanbul tarihi ve saati UTC'ye çevrilir", () => {
    expect(toUtcIso('2026-12-05', 19 * 60)).toBe('2026-12-05T16:00:00.000Z');
    expect(describeTime('2026-12-05T16:00:00.000Z', now)).toMatchObject({
      day: 'sat',
      dayOfMonth: 5,
      time: '19:00',
      slot: 'evening',
      offset: 3,
    });
  });

  it('14 gün, bugünden başlar', () => {
    const days = bookingDays(now);
    expect(days).toHaveLength(14);
    expect(days[0]).toMatchObject({ date: '2026-12-02', day: 'wed', offset: 0 });
    expect(days[1]?.day).toBe('thu');
  });

  it('bugün için en az bir saat sonrası, diğer günler 07:00–22:30', () => {
    expect(startTimes('2026-12-02', now)[0]).toBe(11 * 60);
    const tomorrow = startTimes('2026-12-03', now);
    expect(tomorrow[0]).toBe(7 * 60);
    expect(tomorrow[tomorrow.length - 1]).toBe(22 * 60 + 30);
    expect(tomorrow).toHaveLength(32);
  });

  it('dilimler', () => {
    expect(slotOf(11 * 60 + 30)).toBe('morning');
    expect(slotOf(12 * 60)).toBe('afternoon');
    expect(slotOf(17 * 60)).toBe('evening');
  });

  it('ekranda okunur saat', () => {
    expect(formatProposedTime('2026-12-02T16:00:00.000Z', i18n.t, now)).toBe('Bugün 19:00');
    expect(formatProposedTime('2026-12-03T05:30:00.000Z', i18n.t, now)).toBe('Yarın 08:30');
    expect(formatProposedTime('2026-12-05T16:00:00.000Z', i18n.t, now)).toBe('Cmt 5 Ara 19:00');
  });

  it('seviye aralığı', () => {
    expect(levelRange(['advanced', 'intermediate'])).toEqual({
      min: 'intermediate',
      max: 'advanced',
    });
    expect(levelRange([])).toEqual({ min: null, max: null });
    expect(levelRangeLabel('intermediate', 'advanced', i18n.t)).toBe('Orta – İleri');
    expect(levelRangeLabel(null, null, i18n.t)).toBe('Bütün seviyeler');
  });

  it('form: en az bir, en fazla üç gelecek saat', () => {
    const base = {
      toUser: 'x',
      type: 'singles' as const,
      courtId: null,
      message: '',
      levels: [],
      city: 'İstanbul',
      district: null,
    };
    const future = new Date(Date.now() + 86_400_000).toISOString();
    expect(requestSchema.safeParse({ ...base, times: [future] }).success).toBe(true);
    expect(requestSchema.safeParse({ ...base, times: [] }).error?.issues[0]?.message).toBe(
      'timeRequired',
    );
    expect(
      requestSchema.safeParse({ ...base, times: [future, future, future, future] }).error?.issues[0]
        ?.message,
    ).toBe('tooManyTimes');
    expect(
      requestSchema.safeParse({ ...base, times: ['2020-01-01T00:00:00Z'] }).error?.issues[0]
        ?.message,
    ).toBe('timePassed');
  });
});

const later = new Date(Date.now() + 2 * 86_400_000).toISOString();
const person = (id: string, full_name: string) => ({
  id,
  full_name,
  avatar_url: null,
  self_level: 'intermediate' as const,
  elo: 1200,
  trust_score: 100,
});
const request = (overrides: Partial<MatchRequest>): MatchRequest =>
  ({
    id: 'r',
    type: 'singles',
    status: 'pending',
    proposed_times: [later],
    message: null,
    level_min: null,
    level_max: null,
    city: 'İstanbul',
    district: null,
    accepted_time: null,
    responded_at: null,
    created_at: '2026-12-01T00:00:00Z',
    from_user: 'other',
    to_user: 'me',
    accepted_by: null,
    sender: person('other', 'Zeynep Aksoy'),
    recipient: person('me', 'Elif Test'),
    court: null,
    ...overrides,
  }) as MatchRequest;

const incoming = request({ id: 'r-in' });
const outgoing = request({
  id: 'r-out',
  from_user: 'me',
  to_user: 'other',
  sender: person('me', 'Elif Test'),
  recipient: person('other', 'Mert Yalçın'),
});
const open = request({
  id: 'r-open',
  to_user: null,
  recipient: null,
  type: 'doubles_fourth',
  sender: person('b', 'Burak Şen'),
  from_user: 'b',
});
const stale = request({ id: 'r-stale', proposed_times: ['2020-01-01T00:00:00Z'] });
const accepted = request({ id: 'r-acc', status: 'accepted', accepted_time: later });

describe('teklif grupları', () => {
  it('gelen, açık, giden, geçmiş', () => {
    const groups = groupRequests([incoming, outgoing, open, stale, accepted], 'me');
    expect(groups.incoming.map((r) => r.id)).toEqual(['r-in']);
    expect(groups.open.map((r) => r.id)).toEqual(['r-open']);
    expect(groups.outgoing.map((r) => r.id)).toEqual(['r-out']);
    expect(groups.past.map((r) => r.id)).toEqual(['r-stale', 'r-acc']);
    expect(effectiveStatus(stale)).toBe('expired');
  });
});

const metrics = {
  frame: { x: 0, y: 0, width: 402, height: 874 },
  insets: { top: 62, left: 0, right: 0, bottom: 34 },
};
const wrapper = ({ children }: { children: ReactNode }) => (
  <SafeAreaProvider initialMetrics={metrics}>{children}</SafeAreaProvider>
);

describe('Maçlar sekmesi', () => {
  it('bölümler ve teklife dokununca detay', async () => {
    jest.mocked(useRequests).mockReturnValue({
      data: [incoming, outgoing, open],
      isPending: false,
      isError: false,
      isRefetching: false,
      refetch: jest.fn(),
    } as unknown as ReturnType<typeof useRequests>);
    await render(<MatchesScreen />, { wrapper });
    // Açılışta Maçlar bölümü; gelen teklif sayısı sekme adında.
    expect(screen.getByText('Henüz maç yok')).toBeTruthy();
    await fireEvent.press(screen.getByText('Teklifler (1)'));
    expect(screen.getByText('Gelen teklifler')).toBeTruthy();
    expect(screen.getByText('Açık ilanlar')).toBeTruthy();
    expect(screen.getByText('Gönderdiklerin')).toBeTruthy();
    await fireEvent.press(screen.getByText('Burak Şen'));
    expect(router.push).toHaveBeenCalledWith({
      pathname: '/request/[id]',
      params: { id: 'r-open' },
    });
  });

  it('teklif yoksa açık ilan önerir', async () => {
    jest.mocked(useRequests).mockReturnValue({
      data: [],
      isPending: false,
      isError: false,
      refetch: jest.fn(),
    } as unknown as ReturnType<typeof useRequests>);
    await render(<MatchesScreen />, { wrapper });
    await fireEvent.press(screen.getByText('Teklifler'));
    await fireEvent.press(screen.getAllByRole('button', { name: 'Açık ilan ver' })[0]!);
    expect(router.push).toHaveBeenCalledWith('/request/new');
  });
});

describe('Teklif detayı', () => {
  const mutate = jest.fn();
  beforeEach(() => {
    mutate.mockReset();
    jest.mocked(useRespondToRequest).mockReturnValue({
      mutate,
      isPending: false,
      error: null,
    } as unknown as ReturnType<typeof useRespondToRequest>);
  });

  it('gelen teklif: saat seçmeden kabul edilemez, seçince kabul', async () => {
    jest.mocked(useRequest).mockReturnValue({
      data: incoming,
      isPending: false,
      isError: false,
      refetch: jest.fn(),
    } as unknown as ReturnType<typeof useRequest>);
    await render(<RequestDetailScreen />, { wrapper });
    const accept = screen.getByRole('button', { name: 'Kabul et' });
    expect(accept.props.accessibilityState.disabled).toBe(true);
    await fireEvent.press(screen.getByText(formatProposedTime(later, i18n.t)));
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Kabul et' }));
    });
    expect(mutate.mock.calls[0][0]).toEqual({ id: 'r-in', action: 'accept', chosenTime: later });
    await fireEvent.press(screen.getByRole('button', { name: 'Reddet' }));
    expect(mutate.mock.calls[1][0]).toMatchObject({ id: 'r-in', action: 'decline' });
  });

  it('giden teklif yalnızca iptal edilir', async () => {
    jest.mocked(useRequest).mockReturnValue({
      data: outgoing,
      isPending: false,
      isError: false,
      refetch: jest.fn(),
    } as unknown as ReturnType<typeof useRequest>);
    await render(<RequestDetailScreen />, { wrapper });
    expect(screen.queryByRole('button', { name: 'Kabul et' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Teklifi iptal et' }));
    expect(mutate.mock.calls[0][0]).toMatchObject({ id: 'r-out', action: 'cancel' });
  });

  it('kabul edilmiş teklifte maç saati görünür', async () => {
    jest.mocked(useRequest).mockReturnValue({
      data: accepted,
      isPending: false,
      isError: false,
      refetch: jest.fn(),
    } as unknown as ReturnType<typeof useRequest>);
    await render(<RequestDetailScreen />, { wrapper });
    expect(screen.getByText('Maç saati')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Kabul et' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Sohbete git' }));
    expect(router.push).toHaveBeenCalledWith({ pathname: '/chat/[id]', params: { id: 'c1' } });
  });
});
