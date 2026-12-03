import {
  buildMessages,
  pushText,
  readTickets,
  type PushRow,
} from '../supabase/functions/send-push/messages';

const row = (overrides: Partial<PushRow> = {}): PushRow => ({
  id: 'n1',
  user_id: 'u1',
  kind: 'message',
  payload: { conversation_id: 'c1', name: 'Deniz', preview: 'Kortu ayarladım' },
  tokens: ['ExponentPushToken[a]', 'ExponentPushToken[b]'],
  badge: 3,
  ...overrides,
});

describe('push metinleri', () => {
  it('teklif türüne göre başlık', () => {
    expect(pushText('request_received', { name: 'Ece', type: 'doubles_fourth' })).toEqual({
      title: 'Çiftlere 4. kişi aranıyor',
      body: 'Ece sana teklif gönderdi. Saatlerden birini seç ya da geri çevir.',
    });
  });

  it('kabulde gün ve saat İstanbul saatiyle', () => {
    const { body } = pushText('request_accepted', {
      name: 'Ece',
      time: '2026-12-12T15:00:00Z',
    });
    expect(body).toContain('18:00');
    expect(body).toMatch(/^Ece kabul etti: 12 Aralık Cumartesi/);
  });

  it('mesajda önizleme, fotoğrafta açıklama, ad yoksa yedek', () => {
    expect(pushText('message', { name: 'Deniz', preview: 'Selam' })).toEqual({
      title: 'Deniz',
      body: 'Selam',
    });
    expect(pushText('message', { name: 'Deniz', image: true }).body).toBe('Fotoğraf gönderdi.');
    expect(pushText('message', {}).title).toBe('Bir oyuncu');
  });

  it('skor, gelmedi ve hatırlatma', () => {
    expect(pushText('result_pending', { name: 'Can' }).title).toBe('Skor onayını bekliyor');
    expect(pushText('result_pending', { name: 'Can', no_show: true }).title).toBe(
      'Gelmediğin bildirildi',
    );
    expect(
      pushText('match_reminder', {
        name: 'Can',
        time: '2026-12-12T15:30:00Z',
        court: 'Caddebostan',
      }),
    ).toEqual({ title: 'Maçın saat 18:30', body: 'Rakibin Can · Caddebostan' });
  });

  it('hoca doğrulama sonucu', () => {
    expect(pushText('coach_verification', { status: 'verified' }).title).toBe(
      'Hoca profilin doğrulandı',
    );
    expect(pushText('coach_verification', { status: 'rejected' }).title).toBe(
      'Doğrulama onaylanmadı',
    );
  });
});

describe('Expo mesajları', () => {
  it('her telefona bir mesaj; sohbet mesajları üst üste biner', () => {
    const built = buildMessages([row()]);
    expect(built).toHaveLength(2);
    expect(built[0]?.message).toMatchObject({
      to: 'ExponentPushToken[a]',
      title: 'Deniz',
      body: 'Kortu ayarladım',
      badge: 3,
      threadId: 'c1',
      data: { notificationId: 'n1', kind: 'message' },
    });
  });

  it('hiçbir telefona ulaşamayan bildirim başarısız; kayıtsız adres silinir', () => {
    const built = buildMessages([
      row(),
      row({ id: 'n2', tokens: ['ExponentPushToken[c]'], kind: 'match_reminder', payload: {} }),
    ]);
    const result = readTickets(built, [
      { status: 'error', details: { error: 'DeviceNotRegistered' } },
      { status: 'ok', id: 't2' },
      undefined,
    ]);
    expect(result).toEqual({ failed: ['n2'], deadTokens: ['ExponentPushToken[a]'] });
  });
});
