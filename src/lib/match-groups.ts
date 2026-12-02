import type { Match } from '@/api/matches';
import type { MatchStatus } from '@/types/domain';

/** Gelmeme bildirimi ve itiraz için süre (sunucuda `match_response_window`). */
export const RESPONSE_WINDOW_MS = 72 * 60 * 60 * 1000;
/** Bu süreden az kala iptal güven puanı düşürür. */
export const LATE_CANCEL_MS = 12 * 60 * 60 * 1000;

/** Saati geçen maç, zamanlanmış görev çalışmadan önce de sonuç bekler sayılır. */
export function effectiveMatchStatus(match: Match, now: Date = new Date()): MatchStatus {
  if (match.status === 'scheduled' && Date.parse(match.scheduled_at) <= now.getTime()) {
    return 'awaiting_result';
  }
  return match.status;
}

/**
 * Kullanıcının bu maçta yapması gereken: skor girmek (`enter`), karşı tarafın sonucuna ya
 * da gelmeme bildirimine yanıt vermek (`respond`), karşı tarafı beklemek (`waiting`).
 */
export type MatchAction = 'enter' | 'respond' | 'waiting' | null;

export function matchAction(match: Match, me: string, now: Date = new Date()): MatchAction {
  if (effectiveMatchStatus(match, now) !== 'awaiting_result') return null;
  if (!match.submitted_by) return 'enter';
  return match.submitted_by === me ? 'waiting' : 'respond';
}

/** Oturumdaki kullanıcının tarafı ve rakibi. */
export function sides(match: Match, me: string) {
  const mine = match.player_a === me ? 'a' : 'b';
  return {
    mine,
    me: mine === 'a' ? match.a : match.b,
    opponent: mine === 'a' ? match.b : match.a,
    opponentId: mine === 'a' ? match.player_b : match.player_a,
  } as const;
}

export type MatchGroups = {
  /** Skor girilecek ya da onaylanacak; en üstte. */
  action: Match[];
  upcoming: Match[];
  waiting: Match[];
  past: Match[];
};

/** Maçlar bölümünün grupları. Yaklaşanlar en yakından, diğerleri en yeniden sıralı. */
export function groupMatches(
  matches: readonly Match[],
  me: string,
  now: Date = new Date(),
): MatchGroups {
  const groups: MatchGroups = { action: [], upcoming: [], waiting: [], past: [] };
  for (const match of matches) {
    const status = effectiveMatchStatus(match, now);
    const action = matchAction(match, me, now);
    if (action === 'enter' || action === 'respond') groups.action.push(match);
    else if (action === 'waiting') groups.waiting.push(match);
    else if (status === 'scheduled') groups.upcoming.push(match);
    else groups.past.push(match);
  }
  const byTime = (a: Match, b: Match) => Date.parse(a.scheduled_at) - Date.parse(b.scheduled_at);
  groups.upcoming.sort(byTime);
  groups.action.sort((a, b) => byTime(b, a));
  groups.waiting.sort((a, b) => byTime(b, a));
  groups.past.sort((a, b) => byTime(b, a));
  return groups;
}

/** Gelmeme bildirimi hâlâ yapılabilir mi (maç saatinden sonraki 72 saat). */
export function canReportNoShow(match: Match, me: string, now: Date = new Date()): boolean {
  return (
    matchAction(match, me, now) === 'enter' &&
    now.getTime() - Date.parse(match.scheduled_at) <= RESPONSE_WINDOW_MS
  );
}

/** Sonucun otomatik onaylanacağı an (gönderimden 72 saat sonra). */
export function autoConfirmAt(match: Match): Date | null {
  return match.submitted_at ? new Date(Date.parse(match.submitted_at) + RESPONSE_WINDOW_MS) : null;
}

export function isLateCancel(match: Match, now: Date = new Date()): boolean {
  return Date.parse(match.scheduled_at) - now.getTime() < LATE_CANCEL_MS;
}
