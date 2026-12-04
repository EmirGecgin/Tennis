import { Image } from 'expo-image';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import type { ChatMessage } from '@/api/chat';
import { Skeleton, Text } from '@/components/ui';
import { useMessageImageUrl } from '@/hooks/use-chat';
import { describeTime } from '@/lib/time-slots';
import { cn } from '@/lib/utils';

const IMAGE_SIZE = 220;

export function MessageImage({ path }: { path: string }) {
  const { t } = useTranslation();
  const url = useMessageImageUrl(path);
  if (!url.data) {
    return <Skeleton style={{ width: IMAGE_SIZE, height: IMAGE_SIZE }} className="rounded-card" />;
  }
  return (
    <Image
      source={{ uri: url.data }}
      style={{ width: IMAGE_SIZE, height: IMAGE_SIZE, borderRadius: 16 }}
      contentFit="cover"
      transition={150}
      accessibilityLabel={t('chat.photoA11y')}
    />
  );
}

type MessageBubbleProps = {
  message: ChatMessage;
  mine: boolean;
  /** Yalnızca kendi son mesajında: "Okundu" ya da "Gönderildi". */
  receipt?: 'read' | 'sent';
  /** Karşı tarafın mesajında uzun basınca şikâyet. */
  onReport?: () => void;
};

/** Benim mesajım sağda kort yeşili, karşı tarafınki solda; sistem mesajı ortada. */
export function MessageBubble({ message, mine, receipt, onReport }: MessageBubbleProps) {
  const { t } = useTranslation();

  if (message.is_system) {
    return (
      <View className="items-center py-2">
        <Text variant="caption" className="rounded-full bg-surface-muted px-3 py-1">
          {t(`chat.system.${message.body ?? 'request_accepted'}` as 'chat.system.request_accepted')}
        </Text>
      </View>
    );
  }

  const time = describeTime(message.created_at).time;
  return (
    <Pressable
      disabled={!onReport}
      onLongPress={onReport}
      delayLongPress={400}
      accessibilityHint={onReport ? t('safety.reportMessage') : undefined}
      accessibilityActions={
        onReport ? [{ name: 'longpress', label: t('safety.reportMessage') }] : undefined
      }
      onAccessibilityAction={() => onReport?.()}
      className={cn('max-w-[80%] gap-1 py-1', mine ? 'items-end self-end' : 'self-start')}
    >
      {message.image_path ? <MessageImage path={message.image_path} /> : null}
      {message.body ? (
        <View
          className={cn(
            'rounded-card px-4 py-2',
            mine ? 'rounded-br-md bg-primary' : 'rounded-bl-md border border-line bg-surface',
          )}
        >
          <Text className={mine ? 'text-on-primary' : 'text-text'}>{message.body}</Text>
        </View>
      ) : null}
      <Text variant="caption">
        {receipt ? `${time} · ${t(receipt === 'read' ? 'chat.read' : 'chat.sent')}` : time}
      </Text>
    </Pressable>
  );
}
