import { PROMPT_COOLDOWN_DAYS, shouldAskForPush } from '@/components/push/push-prompt';
import { routeForNotification } from '@/lib/notification-routes';
import { setOpenConversation, shouldShowWhileOpen } from '@/lib/push';

describe('bildirime dokununca açılan ekran', () => {
  it('türüne göre doğru ekran', () => {
    expect(routeForNotification('request_received', { request_id: 'r1' })).toEqual({
      pathname: '/request/[id]',
      params: { id: 'r1' },
    });
    expect(routeForNotification('coach_conversation', { conversation_id: 'c1' })).toEqual({
      pathname: '/chat/[id]',
      params: { id: 'c1' },
    });
    expect(routeForNotification('match_reminder', { match_id: 'm1' })).toEqual({
      pathname: '/match/[id]',
      params: { id: 'm1' },
    });
    expect(routeForNotification('coach_verification', {})).toBe('/coach/verify');
  });

  it('id eksikse ekran açmaz', () => {
    expect(routeForNotification('message', {})).toBeNull();
    expect(routeForNotification('result_pending', { match_id: 5 })).toBeNull();
  });
});

describe('izin kartı', () => {
  const now = Date.parse('2026-12-20T10:00:00Z');

  it('yalnızca henüz sorulmamışsa', () => {
    expect(shouldAskForPush('undetermined', null, now)).toBe(true);
    expect(shouldAskForPush('granted', null, now)).toBe(false);
    expect(shouldAskForPush('denied', null, now)).toBe(false);
  });

  it('"Şimdi değil" sonrası bekleme süresi', () => {
    const recent = new Date(now - 3 * 86400000).toISOString();
    const old = new Date(now - (PROMPT_COOLDOWN_DAYS + 1) * 86400000).toISOString();
    expect(shouldAskForPush('undetermined', recent, now)).toBe(false);
    expect(shouldAskForPush('undetermined', old, now)).toBe(true);
  });
});

describe('uygulama açıkken gelen bildirim', () => {
  afterEach(() => setOpenConversation(null));

  it('açık sohbetin mesajı gösterilmez, başka sohbetinki gösterilir', () => {
    setOpenConversation('c1');
    expect(shouldShowWhileOpen({ kind: 'message', payload: { conversation_id: 'c1' } })).toBe(
      false,
    );
    expect(shouldShowWhileOpen({ kind: 'message', payload: { conversation_id: 'c2' } })).toBe(true);
    expect(shouldShowWhileOpen({ kind: 'match_reminder', payload: {} })).toBe(true);
  });
});
