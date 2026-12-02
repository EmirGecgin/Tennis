import type { TFunction } from 'i18next';

import { describeTime } from '@/lib/time-slots';

/** Listede son mesaj zamanı: bugünse saat, dünse "Dün", daha eskiyse "5 Ara". */
export function formatListTime(iso: string | null, t: TFunction, now: Date = new Date()): string {
  if (!iso) return '';
  const parts = describeTime(iso, now);
  if (parts.offset === 0) return parts.time;
  if (parts.offset === -1) return t('chat.yesterday');
  const months = t('time.monthShort', { returnObjects: true }) as string[];
  return `${parts.dayOfMonth} ${months[parts.month] ?? ''}`;
}

type Preview = {
  last_message_body: string | null;
  last_message_is_system: boolean;
  last_message_has_image: boolean;
  last_message_from_me: boolean;
};

/** Son mesaj önizlemesi: sistem kodu çevrilir, fotoğraf "Fotoğraf" olur. */
export function previewText(row: Preview, t: TFunction): string {
  if (row.last_message_is_system) {
    return t(
      `chat.system.${row.last_message_body ?? 'request_accepted'}` as 'chat.system.request_accepted',
    );
  }
  const text =
    row.last_message_has_image && !row.last_message_body
      ? t('chat.photo')
      : (row.last_message_body ?? '');
  return row.last_message_from_me ? t('chat.you', { text }) : text;
}
