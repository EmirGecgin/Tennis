import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { fireEvent, render, screen } from '@testing-library/react-native';
import * as Sharing from 'expo-sharing';
import type { ReactNode } from 'react';
import { PixelRatio } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';

import MatchDetailScreen from '@/../app/match/[id]/index';
import MatchScoreScreen from '@/../app/match/[id]/score';
import MatchShareScreen from '@/../app/match/[id]/share';
import { MatchRecord } from '@/components/matches/match-record';
import type { Match } from '@/api/matches';
import {
  useMatch,
  useMyEloHistory,
  useRespondToResult,
  useSubmitResult,
} from '@/hooks/use-matches';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn() },
  useLocalSearchParams: () => ({ id: 'm1' }),
}));
jest.mock('@/hooks/use-session', () => ({ useUser: () => ({ id: 'me' }) }));
jest.mock('@/hooks/use-avatar-url', () => ({ useAvatarUrl: () => null }));
jest.mock('@/hooks/use-chat', () => ({ useConversationIdForRequest: () => ({ data: null }) }));
jest.mock('@/hooks/use-players', () => ({
  usePlayersByIds: () => ({
    data: new Map([['other', { id: 'other', full_name: 'Deniz Kaplan' }]]),
  }),
}));
jest.mock('@/api/matches', () => ({ MatchError: class extends Error {} }));

const mutation = () => ({ mutate: jest.fn(), reset: jest.fn(), isPending: false, error: null });
jest.mock('@/hooks/use-matches', () => ({
  useMatch: jest.fn(),
  useMatchesRealtime: jest.fn(),
  useMyEloHistory: jest.fn(() => ({ data: [] })),
  usePlayerStats: () => ({ data: { wins: 3, losses: 2, played: 6 }, isPending: false }),
  useRecentMatches: () => ({
    data: [
      {
        match_id: 'r1',
        played_at: '2026-11-24T17:00:00Z',
        type: 'singles',
        opponent_id: 'other',
        score: [
          { a: 6, b: 4 },
          { a: 6, b: 3 },
        ],
        unfinished: false,
        won: true,
      },
    ],
    isPending: false,
    isError: false,
  }),
  useSubmitResult: jest.fn(),
  useRespondToResult: jest.fn(),
  useReportNoShow: () => mutation(),
  useCancelMatch: () => mutation(),
}));

const person = (id: string, name: string, elo: number) => ({
  id,
  full_name: name,
  avatar_url: null,
  self_level: 'intermediate' as const,
  elo,
  trust_score: 100,
});

const baseMatch: Match = {
  id: 'm1',
  request_id: null,
  type: 'singles',
  status: 'awaiting_result',
  scheduled_at: '2026-12-01T16:00:00Z',
  score: null,
  unfinished: false,
  winner: null,
  submitted_by: null,
  submitted_at: null,
  confirmed_by: null,
  confirmed_at: null,
  no_show_user: null,
  dispute_reason: null,
  cancelled_by: null,
  cancelled_at: null,
  player_a: 'me',
  player_b: 'other',
  a: person('me', 'Zeynep Aksoy', 1200),
  b: person('other', 'Deniz Kaplan', 1200),
  court: null,
};

const metrics = {
  frame: { x: 0, y: 0, width: 402, height: 874 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};
const wrapper = ({ children }: { children: ReactNode }) => (
  <SafeAreaProvider initialMetrics={metrics}>
    <BottomSheetModalProvider>{children}</BottomSheetModalProvider>
  </SafeAreaProvider>
);

function withMatch(match: Match) {
  jest.mocked(useMatch).mockReturnValue({
    data: match,
    isPending: false,
    isError: false,
    refetch: jest.fn(),
  } as unknown as ReturnType<typeof useMatch>);
}

describe('skor girişi', () => {
  it('geçerli skor girilene kadar gönderilemez; sunucu biçiminde gönderir', async () => {
    withMatch(baseMatch);
    const submit = mutation();
    jest
      .mocked(useSubmitResult)
      .mockReturnValue(submit as unknown as ReturnType<typeof useSubmitResult>);
    await render(<MatchScoreScreen />, { wrapper });

    const send = screen.getByRole('button', { name: 'Gönder' });
    expect(send).toBeDisabled();

    // Zeynep (a) iki seti de 6-0 alır: her set için bir dokunuş (hızlı seçim çipleri).
    const six = screen.getAllByRole('radio', { name: 'Zeynep Aksoy, 6' });
    expect(six).toHaveLength(2);
    await fireEvent.press(six[0]!);
    await fireEvent.press(six[1]!);
    expect(screen.getByText('Zeynep Aksoy kazanır')).toBeTruthy();
    expect(screen.getByText('Tahmini Elo değişimin: +20')).toBeTruthy();
    expect(send).not.toBeDisabled();

    await fireEvent.press(send);
    expect(submit.mutate).toHaveBeenCalledWith(
      {
        matchId: 'm1',
        score: [
          { a: 6, b: 0 },
          { a: 6, b: 0 },
        ],
        unfinished: false,
      },
      expect.anything(),
    );
  });

  it('7-6 seçilince tiebreak sayaçları açılır', async () => {
    withMatch(baseMatch);
    jest
      .mocked(useSubmitResult)
      .mockReturnValue(mutation() as unknown as ReturnType<typeof useSubmitResult>);
    await render(<MatchScoreScreen />, { wrapper });
    expect(screen.queryByText('Tiebreak')).toBeNull();
    await fireEvent.press(screen.getAllByRole('radio', { name: 'Zeynep Aksoy, 7' })[0]!);
    await fireEvent.press(screen.getAllByRole('radio', { name: 'Deniz Kaplan, 6' })[0]!);
    expect(screen.getByText('Tiebreak')).toBeTruthy();
  });

  it('çiftlere 4. kişi maçında skorsuz "Oynadık" gönderilebilir', async () => {
    withMatch({ ...baseMatch, type: 'doubles_fourth' });
    const submit = mutation();
    jest
      .mocked(useSubmitResult)
      .mockReturnValue(submit as unknown as ReturnType<typeof useSubmitResult>);
    await render(<MatchScoreScreen />, { wrapper });
    await fireEvent.press(screen.getByRole('button', { name: 'Oynadık, gönder' }));
    expect(submit.mutate).toHaveBeenCalledWith(
      { matchId: 'm1', score: null, unfinished: false },
      expect.anything(),
    );
  });
});

describe('maç detayı', () => {
  it('karşı tarafın girdiği sonucu onaylar', async () => {
    withMatch({
      ...baseMatch,
      score: [
        { a: 2, b: 6 },
        { a: 1, b: 6 },
      ],
      winner: 'other',
      submitted_by: 'other',
      submitted_at: '2026-12-01T20:00:00Z',
    });
    const respond = mutation();
    jest
      .mocked(useRespondToResult)
      .mockReturnValue(respond as unknown as ReturnType<typeof useRespondToResult>);
    await render(<MatchDetailScreen />, { wrapper });
    expect(
      screen.getByText('Deniz Kaplan skoru girdi. Doğruysa onayla, değilse itiraz et.'),
    ).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Onayla' }));
    expect(respond.mutate).toHaveBeenCalledWith(
      { matchId: 'm1', action: 'confirm' },
      expect.anything(),
    );
  });

  it('sonuç beklenmiyorsa skor ekranı açılmaz', async () => {
    withMatch({ ...baseMatch, status: 'completed' });
    jest
      .mocked(useSubmitResult)
      .mockReturnValue(mutation() as unknown as ReturnType<typeof useSubmitResult>);
    await render(<MatchScoreScreen />, { wrapper });
    expect(screen.getByText('Maç bulunamadı')).toBeTruthy();
  });
});

describe('profildeki maç özeti', () => {
  it('başkasının profilinde istatistik ve son maçlar var, Elo grafiği yok', async () => {
    await render(<MatchRecord userId="other" />, { wrapper });
    expect(screen.getByText('Galibiyet')).toBeTruthy();
    expect(
      screen.getByText('Galibiyet ve mağlubiyet yalnızca tekler maçlarından sayılır.'),
    ).toBeTruthy();
    expect(screen.getByText('Deniz Kaplan')).toBeTruthy();
    expect(screen.getByText('6-4 6-3')).toBeTruthy();
    expect(screen.queryByText('Elo')).toBeNull();
  });

  it('kendi profilinde Elo grafiği çizilir', async () => {
    jest.mocked(useMyEloHistory).mockReturnValue({
      data: [
        { match_id: 'r1', elo_before: 1200, elo_after: 1220, created_at: '2026-11-24T18:00:00Z' },
      ],
      isPending: false,
    } as unknown as ReturnType<typeof useMyEloHistory>);
    await render(<MatchRecord userId="me" own />, { wrapper });
    expect(screen.getByLabelText('Elo, 1 maçta 1200 puandan 1220 puana')).toBeTruthy();
  });
});

describe('skor kartı', () => {
  const completed: Match = {
    ...baseMatch,
    status: 'completed',
    score: [
      { a: 6, b: 4 },
      { a: 7, b: 6, tb: [7, 3] },
    ],
    winner: 'me',
  };

  it('tamamlanan maçta kart çizilir ve paylaşılır', async () => {
    withMatch(completed);
    await render(<MatchShareScreen />, { wrapper });
    expect(screen.getByText('Set ve maç!')).toBeTruthy();
    expect(screen.getByText('1 Aralık 2026')).toBeTruthy();
    await fireEvent.press(screen.getByRole('button', { name: 'Paylaş' }));
    expect(captureRef).toHaveBeenCalledWith(
      expect.anything(),
      // Piksel karşılığı 1080×1920 olsun diye boyut ekran oranına bölünür.
      expect.objectContaining({
        width: 1080 / PixelRatio.get(),
        height: 1920 / PixelRatio.get(),
        format: 'png',
      }),
    );
    expect(Sharing.shareAsync).toHaveBeenCalled();
  });

  it('skoru olmayan maçta kart hazır değil', async () => {
    withMatch({ ...completed, score: null });
    await render(<MatchShareScreen />, { wrapper });
    expect(screen.getByText('Kart henüz hazır değil')).toBeTruthy();
  });
});

describe('kutlama', () => {
  const won: Match = {
    ...baseMatch,
    id: 'won-1',
    status: 'completed',
    score: [
      { a: 6, b: 4 },
      { a: 6, b: 4 },
    ],
    winner: 'me',
    submitted_by: 'me',
    confirmed_by: 'other',
  };

  it('kazanılan maçta bir kez gösterilir, kaybedilende hiç', async () => {
    jest
      .mocked(useRespondToResult)
      .mockReturnValue(mutation() as unknown as ReturnType<typeof useRespondToResult>);
    withMatch(won);
    const first = await render(<MatchDetailScreen />, { wrapper });
    expect(await screen.findByText('Set senin!')).toBeTruthy();
    await first.unmount();

    await render(<MatchDetailScreen />, { wrapper });
    expect(screen.queryByText('Set senin!')).toBeNull();

    withMatch({ ...won, id: 'lost-1', winner: 'other' });
    await render(<MatchDetailScreen />, { wrapper });
    expect(screen.queryByText('Set senin!')).toBeNull();
  });
});
