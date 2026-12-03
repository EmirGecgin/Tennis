import type { Href } from 'expo-router';

import type { NotificationKind } from '@/types/domain';

const id = (value: unknown) => (typeof value === 'string' && value ? value : null);

/**
 * Bildirime dokununca açılacak ekran (push ve bildirim merkezi ortak kullanır).
 * Gerekli id yoksa `null`: bildirim merkezi açık kalır.
 */
export function routeForNotification(
  kind: NotificationKind,
  payload: Record<string, unknown>,
): Href | null {
  switch (kind) {
    case 'request_received':
    case 'request_accepted': {
      const request = id(payload.request_id);
      return request ? { pathname: '/request/[id]', params: { id: request } } : null;
    }
    case 'message':
    case 'coach_conversation': {
      const conversation = id(payload.conversation_id);
      return conversation ? { pathname: '/chat/[id]', params: { id: conversation } } : null;
    }
    case 'result_pending':
    case 'result_disputed':
    case 'match_reminder': {
      const match = id(payload.match_id);
      return match ? { pathname: '/match/[id]', params: { id: match } } : null;
    }
    case 'coach_verification':
      return '/coach/verify';
  }
}
