import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import ChatScreen from '@/../app/chat/[id]';
import type { ChatMessage, ConversationSummary } from '@/api/chat';
import { ConversationRow } from '@/components/chat/conversation-row';
import { formatListTime, previewText } from '@/components/chat/format';
import { MessageBubble } from '@/components/chat/message-bubble';
import { useConversation, useConversations, useMessages, useSendMessage } from '@/hooks/use-chat';
import i18n from '@/lib/i18n';

jest.mock('expo-router', () => ({
  router: { push: jest.fn(), back: jest.fn() },
  useLocalSearchParams: () => ({ id: 'c1' }),
  useFocusEffect: jest.fn(),
}));
jest.mock('@/hooks/use-session', () => ({ useUser: () => ({ id: 'me' }) }));
jest.mock('@/hooks/use-avatar-url', () => ({ useAvatarUrl: () => null }));
// Engel/şikâyet menüsü ayrı test ediliyor (safety.test.tsx).
jest.mock('@/components/safety/user-actions', () => ({ UserActions: () => null }));
jest.mock('@/api/chat', () => ({
  MESSAGE_MAX: 2000,
  MessageError: class extends Error {},
}));
jest.mock('@/hooks/use-chat', () => ({
  useConversation: jest.fn(),
  useConversations: jest.fn(),
  useMessages: jest.fn(),
  useSendMessage: jest.fn(),
  useChatRealtime: jest.fn(),
  useMarkRead: () => jest.fn(),
  useMessageImageUrl: () => ({ data: undefined }),
}));

const now = new Date('2026-12-02T15:00:00Z'); // İstanbul 18:00

const summary = (overrides: Partial<ConversationSummary>): ConversationSummary =>
  ({
    conversation_id: 'c1',
    match_request_id: 'r1',
    other_user_id: 'z',
    last_message_at: '2026-12-02T14:05:00Z',
    last_message_body: 'Selam, yarın uygun',
    last_message_is_system: false,
    last_message_has_image: false,
    last_message_from_me: false,
    unread_count: 2,
    is_blocked: false,
    other: { id: 'z', full_name: 'Zeynep Aksoy', avatar_url: null },
    ...overrides,
  }) as ConversationSummary;

const message = (overrides: Partial<ChatMessage>): ChatMessage => ({
  id: 'm',
  conversation_id: 'c1',
  sender_id: 'z',
  is_system: false,
  body: 'Selam',
  image_path: null,
  created_at: '2026-12-02T14:05:00Z',
  ...overrides,
});

describe('sohbet biçimleri', () => {
  it('liste zamanı', () => {
    expect(formatListTime('2026-12-02T14:05:00Z', i18n.t, now)).toBe('17:05');
    expect(formatListTime('2026-12-01T14:05:00Z', i18n.t, now)).toBe('Dün');
    expect(formatListTime('2026-11-25T14:05:00Z', i18n.t, now)).toBe('25 Kas');
    expect(formatListTime(null, i18n.t, now)).toBe('');
  });

  it('son mesaj önizlemesi', () => {
    expect(previewText(summary({}), i18n.t)).toBe('Selam, yarın uygun');
    expect(
      previewText(
        summary({ last_message_is_system: true, last_message_body: 'request_accepted' }),
        i18n.t,
      ),
    ).toBe('Teklif kabul edildi. Kortta görüşürüz!');
    expect(
      previewText(
        summary({
          // Üretilen RPC tipi boş olamaz der; fotoğraflı mesajda gerçekte boş gelir.
          last_message_body: null as unknown as string,
          last_message_has_image: true,
          last_message_from_me: true,
        }),
        i18n.t,
      ),
    ).toBe('Sen: Fotoğraf');
  });
});

describe('sohbet bileşenleri', () => {
  it('satır okunmamış sayısını okur', async () => {
    const onPress = jest.fn();
    await render(<ConversationRow conversation={summary({})} onPress={onPress} />);
    await fireEvent.press(screen.getByLabelText('Zeynep Aksoy, 2 okunmamış mesaj'));
    expect(onPress).toHaveBeenCalled();
  });

  it('kendi son mesajımda okundu bilgisi', async () => {
    await render(<MessageBubble message={message({ sender_id: 'me' })} mine receipt="read" />);
    expect(screen.getByText(/Okundu/)).toBeTruthy();
  });

  it('sistem mesajı çevrilir', async () => {
    await render(
      <MessageBubble
        message={message({ is_system: true, sender_id: null, body: 'request_accepted' })}
        mine={false}
      />,
    );
    expect(screen.getByText('Teklif kabul edildi. Kortta görüşürüz!')).toBeTruthy();
  });
});

describe('Sohbet ekranı', () => {
  const metrics = {
    frame: { x: 0, y: 0, width: 402, height: 874 },
    insets: { top: 62, left: 0, right: 0, bottom: 34 },
  };
  const wrapper = ({ children }: { children: ReactNode }) => (
    <SafeAreaProvider initialMetrics={metrics}>{children}</SafeAreaProvider>
  );
  const mutateAsync = jest.fn(async () => ({}));

  const setup = (conversation: Partial<ConversationSummary> = {}) => {
    jest.mocked(useConversations).mockReturnValue({
      data: [summary(conversation)],
    } as unknown as ReturnType<typeof useConversations>);
    jest.mocked(useConversation).mockReturnValue({
      isPending: false,
      data: {
        id: 'c1',
        match_request_id: 'r1',
        members: [
          { user_id: 'me', last_read_at: '2026-12-02T14:10:00Z' },
          { user_id: 'z', last_read_at: '2026-12-02T14:07:00Z' },
        ],
        request: { accepted_time: '2026-12-03T16:00:00Z', type: 'singles', court: null },
      },
    } as unknown as ReturnType<typeof useConversation>);
    jest.mocked(useMessages).mockReturnValue({
      isPending: false,
      data: {
        pages: [
          [
            message({
              id: 'm3',
              sender_id: 'me',
              body: 'Kort ben ayarlarım',
              created_at: '2026-12-02T14:06:00Z',
            }),
            message({ id: 'm2', sender_id: 'z', body: 'Selam' }),
            message({
              id: 'm1',
              sender_id: null,
              is_system: true,
              body: 'request_accepted',
              created_at: '2026-12-02T14:00:00Z',
            }),
          ],
        ],
      },
      hasNextPage: false,
    } as unknown as ReturnType<typeof useMessages>);
    jest.mocked(useSendMessage).mockReturnValue({
      mutateAsync,
      isPending: false,
      error: null,
    } as unknown as ReturnType<typeof useSendMessage>);
  };

  it('mesajlar, okundu bilgisi ve maç saati', async () => {
    setup();
    await render(<ChatScreen />, { wrapper });
    expect(screen.getByText('Zeynep Aksoy')).toBeTruthy();
    expect(screen.getByText('Kort ben ayarlarım')).toBeTruthy();
    expect(screen.getByText(/Okundu/)).toBeTruthy();
    expect(screen.getByText(/Maç:/)).toBeTruthy();
  });

  it('yazılan mesaj gönderilir', async () => {
    setup();
    await render(<ChatScreen />, { wrapper });
    await fireEvent.changeText(screen.getByLabelText('Mesaj yaz'), 'Görüşürüz');
    await act(async () => {
      await fireEvent.press(screen.getByRole('button', { name: 'Gönder' }));
    });
    expect(mutateAsync).toHaveBeenCalledWith({ body: 'Görüşürüz' });
  });

  it('engel varsa yazma alanı yerine not', async () => {
    setup({ is_blocked: true });
    await render(<ChatScreen />, { wrapper });
    expect(screen.queryByLabelText('Mesaj yaz')).toBeNull();
    expect(screen.getByText('Bu sohbete artık mesaj gönderilemiyor.')).toBeTruthy();
  });
});
