// Push metinleri ve Expo mesajları. Saf TypeScript (Deno'ya özgü bir şey yok): Jest ile de
// test edilir (`__tests__/send-push.test.ts`). Metinler telefonun kilit ekranında görünür;
// uygulama içi bildirim merkezinin metinleri `src/i18n/tr.json`'dadır.

export type NotificationKind =
  | 'request_received'
  | 'request_accepted'
  | 'message'
  | 'result_pending'
  | 'result_disputed'
  | 'match_reminder'
  | 'coach_conversation'
  | 'coach_verification';

export type PushRow = {
  id: string;
  user_id: string;
  kind: NotificationKind;
  payload: Record<string, unknown>;
  tokens: string[];
  badge: number;
};

export type ExpoMessage = {
  to: string;
  title: string;
  body: string;
  data: { notificationId: string; kind: NotificationKind; payload: Record<string, unknown> };
  sound: 'default';
  badge: number;
  channelId: 'default';
  // Aynı sohbetin mesajları bildirim çekmecesinde üst üste biner.
  threadId?: string;
};

const REQUEST_TITLE: Record<string, string> = {
  singles: 'Tekler maçı teklifi',
  doubles_fourth: 'Çiftlere 4. kişi aranıyor',
  practice: 'Antrenman teklifi',
};

const text = (value: unknown, fallback = '') =>
  typeof value === 'string' && value.trim() ? value.trim() : fallback;

const clock = (iso: unknown) => {
  const date = new Date(text(iso));
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('tr-TR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Istanbul',
  }).format(date);
};

const dayAndClock = (iso: unknown) => {
  const date = new Date(text(iso));
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('tr-TR', {
    day: 'numeric',
    month: 'long',
    weekday: 'long',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Istanbul',
  }).format(date);
};

/** Bildirim türü ve parametrelerinden başlık ve gövde. */
export function pushText(
  kind: NotificationKind,
  payload: Record<string, unknown>,
): { title: string; body: string } {
  const name = text(payload.name, 'Bir oyuncu');
  switch (kind) {
    case 'request_received':
      return {
        title: REQUEST_TITLE[text(payload.type)] ?? 'Maç teklifi',
        body: `${name} sana teklif gönderdi. Saatlerden birini seç ya da geri çevir.`,
      };
    case 'request_accepted': {
      const when = dayAndClock(payload.time);
      return {
        title: 'Teklifin kabul edildi',
        body: when
          ? `${name} kabul etti: ${when}. Sohbet açıldı.`
          : `${name} kabul etti. Sohbet açıldı.`,
      };
    }
    case 'message':
      return {
        title: name,
        body: text(payload.preview) || (payload.image ? 'Fotoğraf gönderdi.' : 'Yeni mesaj'),
      };
    case 'result_pending':
      return payload.no_show
        ? {
            title: 'Gelmediğin bildirildi',
            body: `${name} maça gelmediğini bildirdi. Onayla ya da itiraz et.`,
          }
        : {
            title: 'Skor onayını bekliyor',
            body: `${name} maç sonucunu girdi. Onayla ya da itiraz et.`,
          };
    case 'result_disputed':
      return {
        title: 'Sonuca itiraz edildi',
        body: `${name} girdiğin sonuca itiraz etti. Ekibimiz inceleyecek.`,
      };
    case 'match_reminder': {
      const court = text(payload.court);
      const at = clock(payload.time);
      return {
        title: at ? `Maçın saat ${at}` : 'Maçın 2 saat sonra',
        body: court ? `Rakibin ${name} · ${court}` : `Rakibin ${name}`,
      };
    }
    case 'coach_conversation':
      return {
        title: 'Deneme dersi isteği',
        body: `${name} senden deneme dersi istiyor. Sohbetten yanıt ver.`,
      };
    case 'coach_verification':
      return payload.status === 'verified'
        ? {
            title: 'Hoca profilin doğrulandı',
            body: 'İlanında artık doğrulanmış rozeti görünüyor.',
          }
        : {
            title: 'Doğrulama onaylanmadı',
            body: 'Nedenini hoca profilinin doğrulama bölümünde görebilirsin.',
          };
  }
}

/** Her telefon için bir Expo mesajı; `notificationId` hangi bildirime ait olduğunu söyler. */
export function buildMessages(rows: PushRow[]): { message: ExpoMessage; notificationId: string }[] {
  return rows.flatMap((row) => {
    const { title, body } = pushText(row.kind, row.payload);
    const conversation = text(row.payload.conversation_id);
    return row.tokens.map((to) => ({
      notificationId: row.id,
      message: {
        to,
        title,
        body,
        data: { notificationId: row.id, kind: row.kind, payload: row.payload },
        sound: 'default' as const,
        badge: row.badge,
        channelId: 'default' as const,
        ...(conversation ? { threadId: conversation } : {}),
      },
    }));
  });
}

export type ExpoTicket =
  | { status: 'ok'; id: string }
  | { status: 'error'; message?: string; details?: { error?: string } };

/**
 * Expo'nun cevabından: hiçbir telefonuna ulaşılamayan bildirimler ve artık geçersiz adresler.
 * Cevap gelmeyen mesajlar (ağ hatası) başarısız sayılır.
 */
export function readTickets(
  sent: { message: ExpoMessage; notificationId: string }[],
  tickets: (ExpoTicket | undefined)[],
): { failed: string[]; deadTokens: string[] } {
  const delivered = new Set<string>();
  const all = new Set<string>();
  const deadTokens: string[] = [];
  sent.forEach((item, index) => {
    all.add(item.notificationId);
    const ticket = tickets[index];
    if (ticket?.status === 'ok') delivered.add(item.notificationId);
    else if (ticket?.status === 'error' && ticket.details?.error === 'DeviceNotRegistered') {
      deadTokens.push(item.message.to);
    }
  });
  return { failed: [...all].filter((id) => !delivered.has(id)), deadTokens };
}
