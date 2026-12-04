import {
  BadgeCheck,
  CalendarClock,
  CircleAlert,
  ClipboardCheck,
  GraduationCap,
  Handshake,
  MessageCircle,
  Send,
  type LucideIcon,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Icon, PressableScale, Text } from '@/components/ui';
import { notificationText, notificationTime } from '@/lib/notification-text';
import { cn } from '@/lib/utils';
import type { NotificationKind, NotificationRow as Row } from '@/types/domain';

const KIND_ICON: Record<NotificationKind, LucideIcon> = {
  request_received: Send,
  request_accepted: Handshake,
  message: MessageCircle,
  result_pending: ClipboardCheck,
  result_disputed: CircleAlert,
  match_reminder: CalendarClock,
  coach_conversation: GraduationCap,
  coach_verification: BadgeCheck,
};

/** Bildirim merkezi satırı: tür ikonu, başlık, metin, zaman; okunmamışsa nokta. */
export function NotificationRow({ row, onPress }: { row: Row; onPress: () => void }) {
  const { t } = useTranslation();
  const { title, body } = notificationText(row.kind, row.payload, t);
  const unread = !row.read_at;

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={[unread ? t('notifications.unreadA11y') : null, title, body]
        .filter(Boolean)
        .join(', ')}
      onPress={onPress}
      className="flex-row gap-3 border-b border-line py-3"
    >
      <View
        className={cn(
          'h-10 w-10 items-center justify-center rounded-full',
          unread ? 'bg-primary' : 'bg-surface-muted',
        )}
      >
        <Icon
          as={KIND_ICON[row.kind]}
          size={18}
          className={unread ? 'text-on-primary' : 'text-text-muted'}
        />
      </View>
      <View className="flex-1 gap-0.5">
        <View className="flex-row items-center justify-between gap-2">
          <Text variant={unread ? 'bodyStrong' : 'bodyMedium'} numberOfLines={1} className="shrink">
            {title}
          </Text>
          <View className="flex-row items-center gap-2">
            <Text variant="caption">{notificationTime(row.created_at, t)}</Text>
            {unread ? <View className="h-2 w-2 rounded-full bg-clay" /> : null}
          </View>
        </View>
        <Text variant="caption" numberOfLines={2} className={unread ? 'text-text' : undefined}>
          {body}
        </Text>
      </View>
    </PressableScale>
  );
}
