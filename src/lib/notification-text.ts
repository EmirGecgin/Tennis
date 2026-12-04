import type { TFunction } from 'i18next';

import { describeTime } from '@/lib/time-slots';
import type { NotificationKind } from '@/types/domain';

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

/** "12 Ara 18:00"; geçersizse boş. */
function shortWhen(iso: unknown, t: TFunction, now: Date): string {
  const value = text(iso);
  if (!value || Number.isNaN(Date.parse(value))) return '';
  const parts = describeTime(value, now);
  const months = t('time.monthShort', { returnObjects: true }) as string[];
  return `${parts.dayOfMonth} ${months[parts.month] ?? ''} ${parts.time}`;
}

/**
 * Bildirim merkezindeki başlık ve gövde. Telefona giden push metinleri sunucudadır
 * (`supabase/functions/send-push/messages.ts`); ikisi aynı bilgiyi verir.
 */
export function notificationText(
  kind: NotificationKind,
  payload: Record<string, unknown>,
  t: TFunction,
  now: Date = new Date(),
): { title: string; body: string } {
  const name = text(payload.name) || t('notifications.someone');
  switch (kind) {
    case 'request_received': {
      const type = text(payload.type);
      const title = ['singles', 'doubles_fourth', 'practice'].includes(type)
        ? t(
            `notifications.requestReceived.title.${type}` as 'notifications.requestReceived.title.singles',
          )
        : t('notifications.requestReceived.title.other');
      return { title, body: t('notifications.requestReceived.body', { name }) };
    }
    case 'request_accepted': {
      const when = shortWhen(payload.time, t, now);
      return {
        title: t('notifications.requestAccepted.title'),
        body: when
          ? t('notifications.requestAccepted.bodyWithTime', { name, when })
          : t('notifications.requestAccepted.body', { name }),
      };
    }
    case 'message':
      return {
        title: name,
        body:
          text(payload.preview) ||
          (payload.image ? t('notifications.message.photo') : t('notifications.message.fallback')),
      };
    case 'result_pending':
      return payload.no_show
        ? {
            title: t('notifications.resultPending.noShowTitle'),
            body: t('notifications.resultPending.noShowBody', { name }),
          }
        : {
            title: t('notifications.resultPending.title'),
            body: t('notifications.resultPending.body', { name }),
          };
    case 'result_disputed':
      return {
        title: t('notifications.resultDisputed.title'),
        body: t('notifications.resultDisputed.body', { name }),
      };
    case 'match_reminder': {
      const when = shortWhen(payload.time, t, now);
      const court = text(payload.court);
      return {
        title: when
          ? t('notifications.matchReminder.title', { when })
          : t('notifications.matchReminder.titleFallback'),
        body: court
          ? t('notifications.matchReminder.bodyWithCourt', { name, court })
          : t('notifications.matchReminder.body', { name }),
      };
    }
    case 'coach_conversation':
      return {
        title: t('notifications.coachConversation.title'),
        body: t('notifications.coachConversation.body', { name }),
      };
    case 'coach_verification':
      return payload.status === 'verified'
        ? {
            title: t('notifications.coachVerification.verifiedTitle'),
            body: t('notifications.coachVerification.verifiedBody'),
          }
        : {
            title: t('notifications.coachVerification.rejectedTitle'),
            body: t('notifications.coachVerification.rejectedBody'),
          };
  }
}

/** Listede zaman: 1 saatten yeniyse "12 dk", bugünse saat, dünse "Dün", daha eskiyse "5 Ara". */
export function notificationTime(iso: string, t: TFunction, now: Date = new Date()): string {
  const minutes = Math.floor((now.getTime() - Date.parse(iso)) / 60000);
  if (minutes < 1) return t('notifications.justNow');
  if (minutes < 60) return t('notifications.minutesAgo', { count: minutes });
  const parts = describeTime(iso, now);
  if (parts.offset === 0) return parts.time;
  if (parts.offset === -1) return t('chat.yesterday');
  const months = t('time.monthShort', { returnObjects: true }) as string[];
  return `${parts.dayOfMonth} ${months[parts.month] ?? ''}`;
}
