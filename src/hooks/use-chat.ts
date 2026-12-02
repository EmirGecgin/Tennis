import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
  type InfiniteData,
} from '@tanstack/react-query';
import * as React from 'react';

import {
  getConversation,
  getConversationIdForRequest,
  getMessageImageUrl,
  listConversations,
  listMessages,
  markConversationRead,
  MESSAGE_PAGE,
  sendMessage,
  uploadMessageImage,
  type ChatMessage,
} from '@/api/chat';
import { subscribeToTable } from '@/api/realtime';
import type { PickedImage } from '@/lib/image';

export const conversationsKey = ['conversations'] as const;
const messagesKey = (id: string) => ['messages', id] as const;
const conversationKey = (id: string) => ['conversation', id] as const;

export function useConversations(enabled = true) {
  return useQuery({
    queryKey: conversationsKey,
    queryFn: listConversations,
    enabled,
    staleTime: 30 * 1000,
  });
}

/** Herhangi bir sohbete yeni mesaj gelince liste ve rozet tazelenir. */
export function useConversationsRealtime(enabled: boolean) {
  const queryClient = useQueryClient();
  React.useEffect(() => {
    if (!enabled) return;
    return subscribeToTable(
      'messages',
      () => void queryClient.invalidateQueries({ queryKey: conversationsKey }),
      { channel: 'conversations', event: 'INSERT' },
    );
  }, [enabled, queryClient]);
}

export function useConversation(id: string | undefined) {
  return useQuery({
    queryKey: conversationKey(id ?? ''),
    queryFn: () => getConversation(id as string),
    enabled: Boolean(id),
  });
}

export function useConversationIdForRequest(requestId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: ['conversation-for-request', requestId ?? ''],
    queryFn: () => getConversationIdForRequest(requestId as string),
    enabled: Boolean(requestId) && enabled,
  });
}

/** Sayfa sayfa mesajlar (en yeni önce); eski mesajlar yukarı kaydırınca gelir. */
export function useMessages(id: string | undefined) {
  return useInfiniteQuery({
    queryKey: messagesKey(id ?? ''),
    queryFn: ({ pageParam }) => listMessages(id as string, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (last) =>
      last.length === MESSAGE_PAGE ? last[last.length - 1]?.created_at : undefined,
    enabled: Boolean(id),
  });
}

/**
 * Açık sohbet ekranında: yeni mesaj ve karşı tarafın okundu bilgisi anında gelir. Bağlantı
 * koparsa yeniden bağlanınca sorgular tazelenir, kaçan mesaj kalmaz.
 */
export function useChatRealtime(id: string | undefined, onMessage: () => void) {
  const queryClient = useQueryClient();
  const latest = React.useRef(onMessage);
  React.useEffect(() => {
    latest.current = onMessage;
  });

  React.useEffect(() => {
    if (!id) return;
    const filter = `conversation_id=eq.${id}`;
    const stopMessages = subscribeToTable(
      'messages',
      () => {
        void queryClient.invalidateQueries({ queryKey: messagesKey(id) });
        latest.current();
      },
      { channel: `chat-${id}`, filter, event: 'INSERT' },
    );
    const stopMembers = subscribeToTable(
      'conversation_members',
      () => void queryClient.invalidateQueries({ queryKey: conversationKey(id) }),
      { channel: `chat-read-${id}`, filter, event: 'UPDATE' },
    );
    return () => {
      stopMessages();
      stopMembers();
    };
  }, [id, queryClient]);
}

type SendInput = { body?: string; image?: PickedImage };

export function useSendMessage(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ body, image }: SendInput) => {
      const imagePath = image ? await uploadMessageImage(id, image) : undefined;
      return sendMessage(id, { body, imagePath });
    },
    onSuccess: (message) => {
      // Gönderilen mesaj hemen listede görünsün; Realtime aynı mesajı tekrar getirirse yinelenmez.
      queryClient.setQueryData<InfiniteData<ChatMessage[], string | undefined>>(
        messagesKey(id),
        (data) => {
          if (!data) return data;
          const [first = [], ...rest] = data.pages;
          if (first.some((item) => item.id === message.id)) return data;
          return { ...data, pages: [[message, ...first], ...rest] };
        },
      );
      void queryClient.invalidateQueries({ queryKey: conversationsKey });
    },
  });
}

/** Sohbeti okundu işaretler ve listeyi (okunmamış sayısı) tazeler. */
export function useMarkRead(id: string | undefined, userId: string | undefined) {
  const queryClient = useQueryClient();
  return React.useCallback(() => {
    if (!id || !userId) return;
    markConversationRead(id, userId)
      .then(() => queryClient.invalidateQueries({ queryKey: conversationsKey }))
      .catch(() => {
        // Okundu bilgisi bir sonraki açılışta yeniden yazılır.
      });
  }, [id, userId, queryClient]);
}

/** Gizli fotoğrafın süreli adresi; süresi dolmadan yenilenir. */
export function useMessageImageUrl(path: string | null) {
  return useQuery({
    queryKey: ['message-image', path ?? ''],
    queryFn: () => getMessageImageUrl(path as string),
    enabled: Boolean(path),
    staleTime: 50 * 60 * 1000,
  });
}
