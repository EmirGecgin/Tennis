import type { MatchRequest } from '@/api/requests';

/** Bekleyen ama bütün saatleri geçmiş teklif: zamanlanmış görev saatte bir kapatır, arada "süresi doldu" sayılır. */
export function effectiveStatus(
  request: MatchRequest,
  now: Date = new Date(),
): MatchRequest['status'] {
  if (request.status !== 'pending') return request.status;
  const live = request.proposed_times.some((time) => Date.parse(time) > now.getTime());
  return live ? 'pending' : 'expired';
}

/** Kabul için hâlâ seçilebilir saatler. */
export function futureTimes(request: MatchRequest, now: Date = new Date()): string[] {
  return request.proposed_times.filter((time) => Date.parse(time) > now.getTime());
}

export type RequestGroups = {
  incoming: MatchRequest[];
  open: MatchRequest[];
  outgoing: MatchRequest[];
  past: MatchRequest[];
};

/** Maçlar sekmesinin bölümleri. */
export function groupRequests(
  requests: readonly MatchRequest[],
  me: string,
  now: Date = new Date(),
): RequestGroups {
  const groups: RequestGroups = { incoming: [], open: [], outgoing: [], past: [] };
  for (const request of requests) {
    const status = effectiveStatus(request, now);
    if (status !== 'pending') groups.past.push(request);
    else if (request.from_user === me) groups.outgoing.push(request);
    else if (request.to_user === me) groups.incoming.push(request);
    else if (request.to_user === null) groups.open.push(request);
  }
  return groups;
}
