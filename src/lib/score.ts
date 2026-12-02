import type { SetScore } from '@/types/domain';

export type Side = 'a' | 'b';

/** Alınan set sayısına göre önde olan taraf; eşitse `null`. Sonucu sunucu belirler. */
export function leadingSide(sets: readonly SetScore[]): Side | null {
  const balance = sets.reduce((total, set) => total + Math.sign(set.a - set.b), 0);
  if (balance === 0) return null;
  return balance > 0 ? 'a' : 'b';
}

/** Veritabanındaki biçim (`matches.score`): `tb` 7–6 setinin, `mtb` maç tiebreak'inin puanları. */
export type ServerSet = {
  a: number;
  b: number;
  tb?: [number, number];
  mtb?: [number, number];
};

function isInt(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function pair(value: unknown): [number, number] | undefined {
  return Array.isArray(value) && value.length === 2 && isInt(value[0]) && isInt(value[1])
    ? [value[0], value[1]]
    : undefined;
}

/**
 * Sunucu skorunu tabela biçimine çevirir. Maç tiebreak'i tabelada puanlarıyla (10–8)
 * görünür. Tanınmayan biçimde boş liste döner.
 */
export function parseScore(value: unknown): SetScore[] {
  if (!Array.isArray(value)) return [];
  const sets: SetScore[] = [];
  for (const raw of value) {
    if (typeof raw !== 'object' || raw === null) return [];
    const set = raw as Record<string, unknown>;
    const mtb = pair(set.mtb);
    if (mtb) {
      sets.push({ a: mtb[0], b: mtb[1], matchTiebreak: true });
      continue;
    }
    if (!isInt(set.a) || !isInt(set.b)) return [];
    const tb = pair(set.tb);
    sets.push(
      tb ? { a: set.a, b: set.b, tiebreak: { a: tb[0], b: tb[1] } } : { a: set.a, b: set.b },
    );
  }
  return sets;
}

/** Tabela biçimini sunucuya gönderilecek biçime çevirir. */
export function toServerScore(sets: readonly SetScore[]): ServerSet[] {
  return sets.map((set) => {
    if (set.matchTiebreak) {
      return { a: set.a > set.b ? 1 : 0, b: set.a > set.b ? 0 : 1, mtb: [set.a, set.b] };
    }
    return set.tiebreak
      ? { a: set.a, b: set.b, tb: [set.tiebreak.a, set.tiebreak.b] }
      : { a: set.a, b: set.b };
  });
}

/** Tiebreak geçerli mi: en az `target` puan, fark en az 2; uzarsa fark tam 2. */
export function isValidTiebreak(x: number, y: number, target: number): boolean {
  const high = Math.max(x, y);
  const diff = Math.abs(x - y);
  return high >= target && diff >= 2 && (high === target || diff === 2);
}

/** Setin durumu: kazanan taraf, yarım (`open`) ya da geçersiz. */
export function setOutcome(set: SetScore): Side | 'open' | 'invalid' {
  const { a, b } = set;
  const high = Math.max(a, b);
  const low = Math.min(a, b);
  const side: Side = a > b ? 'a' : 'b';
  if (set.matchTiebreak) return isValidTiebreak(a, b, 10) ? side : 'invalid';
  if ((high === 6 && low <= 4) || (high === 7 && low === 5)) {
    return set.tiebreak ? 'invalid' : side;
  }
  if (high === 7 && low === 6) {
    if (!set.tiebreak) return 'invalid';
    const { a: ta, b: tb } = set.tiebreak;
    return isValidTiebreak(ta, tb, 7) && ta > tb === a > b ? side : 'invalid';
  }
  if (high <= 6 && !set.tiebreak) return 'open';
  return 'invalid';
}

export type ScoreCheck =
  | { ok: true; winner: Side | null }
  | { ok: false; reason: 'incomplete' | 'invalidSet' | 'tooManySets' | 'decided' };

/**
 * Sunucudaki `validate_match_score` ile aynı kurallar (önizleme ve düğme durumu için;
 * son karar sunucunun): en iyi 3 set, 7–6'da tiebreak, 3. set yerine maç tiebreak'i,
 * yarım kalan maçta son set yarım olabilir ve kazanan yoktur.
 */
export function checkScore(sets: readonly SetScore[], unfinished = false): ScoreCheck {
  if (sets.length > 3) return { ok: false, reason: 'tooManySets' };
  if (sets.length === 0)
    return unfinished ? { ok: true, winner: null } : { ok: false, reason: 'incomplete' };
  const won = { a: 0, b: 0 };
  for (const [index, set] of sets.entries()) {
    if (won.a === 2 || won.b === 2) return { ok: false, reason: 'tooManySets' };
    if (set.matchTiebreak && index !== 2) return { ok: false, reason: 'invalidSet' };
    const outcome = setOutcome(set);
    if (outcome === 'invalid') return { ok: false, reason: 'invalidSet' };
    if (outcome === 'open') {
      if (!unfinished) return { ok: false, reason: 'incomplete' };
      if (index !== sets.length - 1) return { ok: false, reason: 'invalidSet' };
      continue;
    }
    won[outcome] += 1;
  }
  if (unfinished) {
    return won.a === 2 || won.b === 2
      ? { ok: false, reason: 'decided' }
      : { ok: true, winner: null };
  }
  if (won.a === 2) return { ok: true, winner: 'a' };
  if (won.b === 2) return { ok: true, winner: 'b' };
  return { ok: false, reason: 'incomplete' };
}

/** Skoru diğer oyuncunun tarafından gösterir ("a" her zaman bakan kişi olsun diye). */
export function flipScore(sets: readonly SetScore[]): SetScore[] {
  return sets.map((set) => ({
    a: set.b,
    b: set.a,
    ...(set.tiebreak ? { tiebreak: { a: set.tiebreak.b, b: set.tiebreak.a } } : {}),
    ...(set.matchTiebreak ? { matchTiebreak: true } : {}),
  }));
}

/** "6-4 7-6(5) 10-8": kısa skor metni; tiebreak'te kaybedenin puanı parantezde. */
export function scoreText(sets: readonly SetScore[]): string {
  return sets
    .map((set) => {
      const base = `${set.a}-${set.b}`;
      if (!set.tiebreak) return base;
      return `${base}(${Math.min(set.tiebreak.a, set.tiebreak.b)})`;
    })
    .join(' ');
}

/** Elo K faktörü (sunucuyla aynı): ilk 10 onaylı maçta 40, sonra 24. */
export function eloKFactor(confirmedMatches: number): number {
  return confirmedMatches < 10 ? 40 : 24;
}

/** Bir oyuncunun tahmini Elo değişimi (yalnızca önizleme; hesabı sunucu yapar). */
export function eloDelta(own: number, opponent: number, won: boolean, k: number): number {
  const expected = 1 / (1 + 10 ** ((opponent - own) / 400));
  return Math.round(k * ((won ? 1 : 0) - expected));
}
