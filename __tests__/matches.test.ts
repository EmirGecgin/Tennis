import type { Match } from '@/api/matches';
import {
  canReportNoShow,
  effectiveMatchStatus,
  groupMatches,
  isLateCancel,
  matchAction,
} from '@/lib/match-groups';
import {
  checkScore,
  eloDelta,
  eloKFactor,
  flipScore,
  parseScore,
  scoreText,
  toServerScore,
} from '@/lib/score';

describe('checkScore (sunucudaki validate_match_score ile aynı kurallar)', () => {
  it.each([
    [
      [
        { a: 6, b: 4 },
        { a: 7, b: 6, tiebreak: { a: 7, b: 5 } },
      ],
      'a',
    ],
    [
      [
        { a: 4, b: 6 },
        { a: 6, b: 3 },
        { a: 8, b: 10, matchTiebreak: true },
      ],
      'b',
    ],
    [
      [
        { a: 7, b: 6, tiebreak: { a: 12, b: 10 } },
        { a: 6, b: 7, tiebreak: { a: 5, b: 7 } },
        { a: 7, b: 5 },
      ],
      'a',
    ],
  ] as const)('geçerli skor %#', (sets, winner) => {
    expect(checkScore(sets)).toEqual({ ok: true, winner });
  });

  it.each([
    [
      '6-5 bitmiş set değil',
      [
        { a: 6, b: 5 },
        { a: 6, b: 0 },
      ],
      'incomplete',
    ],
    [
      '7-6 tiebreaksiz',
      [
        { a: 7, b: 6 },
        { a: 6, b: 0 },
      ],
      'invalidSet',
    ],
    [
      'tiebreak farkı 1',
      [
        { a: 7, b: 6, tiebreak: { a: 7, b: 6 } },
        { a: 6, b: 0 },
      ],
      'invalidSet',
    ],
    [
      'tiebreak kazananı ters',
      [
        { a: 7, b: 6, tiebreak: { a: 5, b: 7 } },
        { a: 6, b: 0 },
      ],
      'invalidSet',
    ],
    [
      'maç bitince set',
      [
        { a: 6, b: 0 },
        { a: 6, b: 0 },
        { a: 6, b: 0 },
      ],
      'tooManySets',
    ],
    [
      "maç tiebreak'i 2. sette",
      [
        { a: 6, b: 0 },
        { a: 10, b: 8, matchTiebreak: true },
      ],
      'invalidSet',
    ],
    ['tek set', [{ a: 6, b: 4 }], 'incomplete'],
  ] as const)('%s', (_label, sets, reason) => {
    expect(checkScore(sets)).toEqual({ ok: false, reason });
  });

  it('yarım kalan maç: son set yarım olabilir, kazanan yok', () => {
    expect(
      checkScore(
        [
          { a: 6, b: 3 },
          { a: 2, b: 1 },
        ],
        true,
      ),
    ).toEqual({ ok: true, winner: null });
    expect(checkScore([], true)).toEqual({ ok: true, winner: null });
    expect(
      checkScore(
        [
          { a: 6, b: 4 },
          { a: 6, b: 2 },
        ],
        true,
      ),
    ).toEqual({
      ok: false,
      reason: 'decided',
    });
  });
});

describe('skor biçimi', () => {
  const server = [
    { a: 4, b: 6 },
    { a: 7, b: 6, tb: [7, 5] },
    { a: 0, b: 1, mtb: [8, 10] },
  ];

  it('sunucu biçimini tabelaya ve geri çevirir', () => {
    const sets = parseScore(server);
    expect(sets).toEqual([
      { a: 4, b: 6 },
      { a: 7, b: 6, tiebreak: { a: 7, b: 5 } },
      { a: 8, b: 10, matchTiebreak: true },
    ]);
    expect(toServerScore(sets)).toEqual(server);
  });

  it('tanınmayan biçimde boş liste', () => {
    expect(parseScore(null)).toEqual([]);
    expect(parseScore([{ a: 'x' }])).toEqual([]);
  });

  it('diğer oyuncunun tarafından gösterir ve kısa metin üretir', () => {
    const flipped = flipScore(parseScore(server));
    expect(scoreText(flipped)).toBe('6-4 6-7(5) 10-8');
  });
});

describe('Elo önizlemesi (sunucuyla aynı formül)', () => {
  it('K faktörü 10 maçtan sonra 24', () => {
    expect(eloKFactor(9)).toBe(40);
    expect(eloKFactor(10)).toBe(24);
  });

  it('eşit Elo, K=40: ±20; 200 fark: +30 / −18 (pgTAP testindeki örnek)', () => {
    expect(eloDelta(1200, 1200, true, 40)).toBe(20);
    expect(eloDelta(1200, 1200, false, 40)).toBe(-20);
    expect(eloDelta(1200, 1400, true, 40)).toBe(30);
    expect(eloDelta(1400, 1200, false, 24)).toBe(-18);
  });
});

describe('maç grupları', () => {
  const me = 'me';
  const now = new Date('2026-12-02T12:00:00Z');
  const base = {
    request_id: null,
    type: 'singles',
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
    player_a: me,
    player_b: 'other',
    a: null,
    b: null,
    court: null,
  } as const;
  const match = (overrides: Partial<Match> & Pick<Match, 'id' | 'status' | 'scheduled_at'>) =>
    ({ ...base, ...overrides }) as Match;

  const upcoming = match({ id: 'up', status: 'scheduled', scheduled_at: '2026-12-02T18:00:00Z' });
  const justPlayed = match({
    id: 'past',
    status: 'scheduled',
    scheduled_at: '2026-12-02T09:00:00Z',
  });
  const mine = match({
    id: 'mine',
    status: 'awaiting_result',
    scheduled_at: '2026-12-01T18:00:00Z',
    submitted_by: me,
  });
  const theirs = match({
    id: 'theirs',
    status: 'awaiting_result',
    scheduled_at: '2026-12-01T17:00:00Z',
    submitted_by: 'other',
  });
  const done = match({ id: 'done', status: 'completed', scheduled_at: '2026-11-20T18:00:00Z' });

  it('saati geçen maç sonuç bekler', () => {
    expect(effectiveMatchStatus(justPlayed, now)).toBe('awaiting_result');
    expect(matchAction(justPlayed, me, now)).toBe('enter');
    expect(matchAction(mine, me, now)).toBe('waiting');
    expect(matchAction(theirs, me, now)).toBe('respond');
    expect(matchAction(upcoming, me, now)).toBeNull();
  });

  it('gruplar: sıra sende, yaklaşan, bekleyen, oynananlar', () => {
    const groups = groupMatches([done, upcoming, mine, theirs, justPlayed], me, now);
    expect(groups.action.map((m) => m.id)).toEqual(['past', 'theirs']);
    expect(groups.upcoming.map((m) => m.id)).toEqual(['up']);
    expect(groups.waiting.map((m) => m.id)).toEqual(['mine']);
    expect(groups.past.map((m) => m.id)).toEqual(['done']);
  });

  it('gelmeme 72 saat içinde, geç iptal 12 saatten az kala', () => {
    expect(canReportNoShow(justPlayed, me, now)).toBe(true);
    expect(canReportNoShow(justPlayed, me, new Date('2026-12-06T12:00:00Z'))).toBe(false);
    expect(isLateCancel(upcoming, now)).toBe(true);
    expect(isLateCancel(upcoming, new Date('2026-12-01T12:00:00Z'))).toBe(false);
  });
});
