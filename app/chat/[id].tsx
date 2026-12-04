import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import * as React from 'react';
import { GraduationCap } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { AppState, FlatList, View } from 'react-native';

import { MessageError } from '@/api/chat';
import { Composer } from '@/components/chat/composer';
import { MessageBubble } from '@/components/chat/message-bubble';
import { useAskForPush } from '@/components/push/push-prompt';
import { formatProposedTime } from '@/components/requests/format';
import { LoadError } from '@/components/system/load-error';
import { Screen } from '@/components/system/screen';
import { UserActions } from '@/components/safety/user-actions';
import { ScreenHeader } from '@/components/system/screen-header';
import { Button, EmptyState, Skeleton, Text } from '@/components/ui';
import {
  useChatRealtime,
  useConversation,
  useConversations,
  useMarkRead,
  useMessages,
  useSendMessage,
} from '@/hooks/use-chat';
import { useUser } from '@/hooks/use-session';
import { setOpenConversation } from '@/lib/push';

export default function ChatScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const user = useUser();
  const me = user?.id;
  const conversation = useConversation(id);
  const conversations = useConversations();
  const messages = useMessages(id);
  const send = useSendMessage(id ?? '');
  const markRead = useMarkRead(id, me);
  const askForPush = useAskForPush();

  useChatRealtime(id, markRead);
  // Ekran öndeyken ve uygulama öne gelince okundu sayılır.
  useFocusEffect(markRead);
  // Açık sohbetin mesajı uygulama içinde ayrıca üstten düşmesin.
  useFocusEffect(
    React.useCallback(() => {
      setOpenConversation(id ?? null);
      return () => setOpenConversation(null);
    }, [id]),
  );
  React.useEffect(() => {
    const subscription = AppState.addEventListener('change', (status) => {
      if (status === 'active') markRead();
    });
    return () => subscription.remove();
  }, [markRead]);

  const summary = conversations.data?.find((item) => item.conversation_id === id);
  const name = summary?.other?.full_name ?? t('request.detail.hiddenPerson');
  const header = (
    <ScreenHeader
      title={name}
      onBack={() => router.back()}
      action={
        summary?.other ? (
          <UserActions
            userId={summary.other.id}
            name={summary.other.full_name}
            onBlocked={() => router.back()}
          />
        ) : undefined
      }
    />
  );

  if (conversation.isPending || messages.isPending) {
    return (
      <Screen header={header}>
        <View className="gap-3" testID="chat-loading">
          <Skeleton className="h-12 w-2/3" />
          <Skeleton className="h-12 w-1/2 self-end" />
        </View>
      </Screen>
    );
  }
  if (conversation.isError || messages.isError) {
    return (
      <Screen header={header}>
        <LoadError
          onRetry={() => {
            if (conversation.isError) void conversation.refetch();
            if (messages.isError) void messages.refetch();
          }}
        />
      </Screen>
    );
  }

  if (!conversation.data) {
    return (
      <Screen header={header}>
        <EmptyState
          title={t('chat.notFound.title')}
          description={t('chat.notFound.description')}
          action={{ label: t('common.back'), variant: 'outline', onPress: () => router.back() }}
        />
      </Screen>
    );
  }

  const items = messages.data?.pages.flat() ?? [];
  const other = conversation.data.members.find((member) => member.user_id !== me);
  const otherReadAt = other ? Date.parse(other.last_read_at) : 0;
  // Okundu bilgisi yalnızca son gönderdiğim mesajın altında.
  const lastMine = items.find((item) => item.sender_id === me && !item.is_system);
  const request = conversation.data.request;
  const blocked =
    Boolean(summary?.is_blocked) ||
    (send.error instanceof MessageError && send.error.reason === 'blocked');

  const sendError =
    send.error instanceof MessageError
      ? t(`chat.error.${send.error.reason}`)
      : send.error
        ? t('chat.error.unknown')
        : null;

  return (
    <Screen
      header={header}
      className="gap-3"
      style={{ paddingTop: 8, paddingBottom: 0 }}
      footer={
        blocked ? (
          <Text variant="caption" className="text-center">
            {t('chat.blocked')}
          </Text>
        ) : (
          <Composer
            sending={send.isPending}
            error={sendError}
            onSend={async (content) => {
              await send.mutateAsync(content);
              askForPush('message');
            }}
          />
        )
      }
    >
      {request?.accepted_time ? (
        <View className="flex-row items-center justify-between gap-3 rounded-card bg-court px-4 py-3">
          <Text variant="bodyStrong" className="flex-1 text-on-court" numberOfLines={1}>
            {t('chat.matchAt', { time: formatProposedTime(request.accepted_time, t) })}
          </Text>
          {request.court ? (
            <Button
              size="sm"
              variant="secondary"
              label={request.court.name}
              onPress={() =>
                router.push({ pathname: '/court/[id]', params: { id: request.court!.id } })
              }
            />
          ) : null}
        </View>
      ) : null}
      {conversation.data.coach_id && conversation.data.coach_id !== me ? (
        <Button
          size="sm"
          variant="secondary"
          icon={GraduationCap}
          label={t('chat.coachProfile')}
          className="self-start"
          onPress={() =>
            router.push({
              pathname: '/coach/[id]',
              params: { id: conversation.data!.coach_id! },
            })
          }
        />
      ) : null}
      <FlatList
        inverted
        className="-mx-5 flex-1"
        contentContainerClassName="px-5 py-2"
        data={items}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <MessageBubble
            message={item}
            mine={item.sender_id === me}
            onReport={
              item.sender_id && item.sender_id !== me && !item.is_system
                ? () =>
                    router.push({
                      pathname: '/report',
                      params: { type: 'message', id: item.id, userId: item.sender_id!, name },
                    })
                : undefined
            }
            receipt={
              item.id === lastMine?.id
                ? otherReadAt >= Date.parse(item.created_at)
                  ? 'read'
                  : 'sent'
                : undefined
            }
          />
        )}
        onEndReached={() => {
          if (messages.hasNextPage && !messages.isFetchingNextPage) void messages.fetchNextPage();
        }}
        onEndReachedThreshold={0.3}
        keyboardShouldPersistTaps="handled"
      />
    </Screen>
  );
}
