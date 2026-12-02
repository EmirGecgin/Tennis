import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { formatProposedTime } from '@/components/requests/format';
import { Avatar, Badge, PressableScale, Text, type BadgeTone } from '@/components/ui';
import { useAvatarUrl } from '@/hooks/use-avatar-url';
import type { MatchRequest } from '@/api/requests';
import { effectiveStatus } from '@/lib/request-groups';

const statusTone: Record<MatchRequest['status'], BadgeTone> = {
  pending: 'accent',
  accepted: 'success',
  declined: 'neutral',
  cancelled: 'neutral',
  expired: 'neutral',
};

type RequestCardProps = {
  request: MatchRequest;
  me: string;
  onPress: () => void;
};

/** Teklif satırı: karşı taraf, tür, saatler, durum. */
export function RequestCard({ request, me, onPress }: RequestCardProps) {
  const { t } = useTranslation();
  const outgoing = request.from_user === me;
  // Giden teklifte karşı taraf alıcı, diğerlerinde gönderen. Açık ilanı biz verdiysek
  // ve henüz kimse almadıysa karşı taraf yok.
  const other = outgoing ? request.recipient : request.sender;
  const avatarUrl = useAvatarUrl(other?.avatar_url);
  const status = effectiveStatus(request);
  const name =
    other?.full_name ??
    (outgoing && request.to_user === null
      ? t('request.detail.openBy')
      : t('request.detail.hiddenPerson'));

  const times =
    status === 'accepted' && request.accepted_time
      ? formatProposedTime(request.accepted_time, t)
      : request.proposed_times.map((time) => formatProposedTime(time, t)).join(' · ');

  return (
    <PressableScale
      accessibilityRole="button"
      onPress={onPress}
      className="flex-row gap-3 border-b border-line py-3"
    >
      <Avatar name={name} uri={avatarUrl} />
      <View className="flex-1 gap-1">
        <View className="flex-row items-center justify-between gap-2">
          <Text variant="bodyStrong" numberOfLines={1} className="shrink">
            {name}
          </Text>
          <Badge tone={statusTone[status]} label={t(`request.status.${status}`)} />
        </View>
        <Text variant="caption" numberOfLines={1}>
          {[t(`request.type.${request.type}`), request.court?.name ?? request.district]
            .filter(Boolean)
            .join(' · ')}
        </Text>
        <Text variant="bodyMedium" numberOfLines={2}>
          {times}
        </Text>
      </View>
    </PressableScale>
  );
}
