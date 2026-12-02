import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import type { ConversationSummary } from '@/api/chat';
import { formatListTime, previewText } from '@/components/chat/format';
import { Avatar, PressableScale, Text } from '@/components/ui';
import { useAvatarUrl } from '@/hooks/use-avatar-url';
import { cn } from '@/lib/utils';

/** Sohbet listesi satırı: karşı taraf, son mesaj, zaman ve okunmamış sayısı. */
export function ConversationRow({
  conversation,
  onPress,
}: {
  conversation: ConversationSummary;
  onPress: () => void;
}) {
  const { t } = useTranslation();
  const avatarUrl = useAvatarUrl(conversation.other?.avatar_url);
  const name = conversation.other?.full_name ?? t('request.detail.hiddenPerson');
  const unread = conversation.unread_count;

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={unread > 0 ? `${name}, ${t('chat.unreadA11y', { count: unread })}` : name}
      onPress={onPress}
      className="flex-row items-center gap-3 border-b border-line py-3"
    >
      <Avatar name={name} uri={avatarUrl} />
      <View className="flex-1 gap-1">
        <View className="flex-row items-center justify-between gap-2">
          <Text variant="bodyStrong" numberOfLines={1} className="shrink">
            {name}
          </Text>
          <Text variant="caption">{formatListTime(conversation.last_message_at, t)}</Text>
        </View>
        <View className="flex-row items-center justify-between gap-2">
          <Text
            variant={unread > 0 ? 'bodyMedium' : 'caption'}
            numberOfLines={1}
            className={cn('shrink', unread > 0 && 'text-text')}
          >
            {previewText(conversation, t)}
          </Text>
          {unread > 0 ? (
            <View className="h-6 min-w-6 items-center justify-center rounded-full bg-accent px-2">
              <Text variant="label" className="text-on-accent">
                {unread}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </PressableScale>
  );
}
