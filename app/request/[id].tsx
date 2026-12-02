import { router, useLocalSearchParams } from 'expo-router';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { RequestError } from '@/api/requests';
import { formatProposedTime, levelRangeLabel } from '@/components/requests/format';
import { Screen } from '@/components/system/screen';
import { ScreenHeader } from '@/components/system/screen-header';
import {
  Avatar,
  Badge,
  Button,
  Chip,
  EmptyState,
  LevelBadge,
  ListItem,
  Skeleton,
  Text,
} from '@/components/ui';
import { useAvatarUrl } from '@/hooks/use-avatar-url';
import { useConversationIdForRequest } from '@/hooks/use-chat';
import { useRequest, useRespondToRequest } from '@/hooks/use-requests';
import { useUser } from '@/hooks/use-session';
import { haptics } from '@/lib/haptics';
import { effectiveStatus, futureTimes } from '@/lib/request-groups';

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View className="gap-2">
      <Text variant="label">{label}</Text>
      {children}
    </View>
  );
}

export default function RequestDetailScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const user = useUser();
  const me = user?.id ?? '';
  const { data: request, isPending, isError, refetch } = useRequest(id);
  const respond = useRespondToRequest();
  const chatId = useConversationIdForRequest(id, request?.status === 'accepted');
  const [chosen, setChosen] = React.useState<string | null>(null);

  const header = <ScreenHeader title={t('request.detail.title')} onBack={() => router.back()} />;
  const outgoing = request?.from_user === me;
  const other = outgoing ? request?.recipient : request?.sender;
  const avatarUrl = useAvatarUrl(other?.avatar_url);

  if (isPending) {
    return (
      <Screen header={header}>
        <View className="gap-4" testID="request-loading">
          <Skeleton className="h-16" />
          <Skeleton className="h-32" />
        </View>
      </Screen>
    );
  }
  if (isError || !request) {
    return (
      <Screen header={header}>
        {isError ? (
          <EmptyState
            title={t('matches.error.title')}
            description={t('matches.error.description')}
            action={{ label: t('common.retry'), onPress: () => void refetch() }}
          />
        ) : (
          <EmptyState
            title={t('request.detail.notFound.title')}
            description={t('request.detail.notFound.description')}
            action={{ label: t('common.back'), variant: 'outline', onPress: () => router.back() }}
          />
        )}
      </Screen>
    );
  }

  const status = effectiveStatus(request);
  const pending = status === 'pending';
  const canAccept = pending && !outgoing;
  const canDecline = pending && request.to_user === me;
  const canCancel = pending && outgoing;
  const choices = futureTimes(request);
  const name =
    other?.full_name ??
    (outgoing && request.to_user === null
      ? t('request.detail.openBy')
      : t('request.detail.hiddenPerson'));

  const failure =
    respond.error instanceof RequestError
      ? t(`request.failure.${respond.error.reason}`)
      : respond.error
        ? t('request.failure.unknown')
        : null;

  const act = (action: 'accept' | 'decline' | 'cancel') =>
    respond.mutate(
      {
        id: request.id,
        action,
        chosenTime: action === 'accept' ? (chosen ?? undefined) : undefined,
      },
      {
        onSuccess: (conversation) => {
          if (action !== 'accept') return haptics.tap();
          haptics.success();
          if (conversation) openChat(conversation);
        },
      },
    );

  const openChat = (conversation: string) =>
    router.push({ pathname: '/chat/[id]', params: { id: conversation } });

  const footer =
    status === 'accepted' && chatId.data ? (
      <Button
        variant="accent"
        size="lg"
        label={t('chat.goToChat')}
        onPress={() => openChat(chatId.data as string)}
      />
    ) : canAccept || canCancel ? (
      <>
        {failure ? (
          <Text variant="caption" accessibilityLiveRegion="polite" className="text-danger">
            {failure}
          </Text>
        ) : null}
        {canAccept ? (
          <Button
            variant="accent"
            size="lg"
            label={
              request.to_user === null ? t('request.detail.acceptOpen') : t('request.detail.accept')
            }
            disabled={!chosen}
            loading={respond.isPending && respond.variables?.action === 'accept'}
            onPress={() => act('accept')}
          />
        ) : null}
        {canDecline ? (
          <Button
            variant="ghostDanger"
            label={t('request.detail.decline')}
            loading={respond.isPending && respond.variables?.action === 'decline'}
            onPress={() => act('decline')}
          />
        ) : null}
        {canCancel ? (
          <Button
            variant="outline"
            label={t('request.detail.cancel')}
            loading={respond.isPending}
            onPress={() => act('cancel')}
          />
        ) : null}
      </>
    ) : undefined;

  return (
    <Screen scroll header={header} footer={footer}>
      <View className="flex-row items-center gap-3">
        <Avatar name={name} uri={avatarUrl} size="lg" />
        <View className="flex-1 gap-1">
          <Text variant="heading" numberOfLines={2}>
            {name}
          </Text>
          {other ? <LevelBadge level={other.self_level} elo={other.elo} /> : null}
        </View>
      </View>

      <View className="flex-row flex-wrap gap-2">
        <Badge
          tone={pending ? 'accent' : status === 'accepted' ? 'success' : 'neutral'}
          label={t(`request.status.${status}`)}
        />
        <Badge label={t(`request.type.${request.type}`)} />
        {request.to_user === null && !outgoing ? (
          <Badge label={t('request.detail.openBy')} />
        ) : null}
      </View>

      {status === 'accepted' && request.accepted_time ? (
        <View className="gap-1 rounded-card-lg bg-court p-5">
          <Text variant="label" className="text-on-court">
            {t('request.detail.matchAt')}
          </Text>
          <Text variant="stat" className="text-on-court">
            {formatProposedTime(request.accepted_time, t)}
          </Text>
          <Text className="text-on-court">{t('request.detail.acceptedDescription')}</Text>
        </View>
      ) : (
        <Section label={canAccept ? t('request.detail.chooseTime') : t('request.detail.times')}>
          <View className="flex-row flex-wrap gap-2">
            {(canAccept ? choices : request.proposed_times).map((time) => (
              <Chip
                key={time}
                label={formatProposedTime(time, t)}
                selected={chosen === time}
                disabled={!canAccept}
                onPress={() => setChosen(time)}
              />
            ))}
          </View>
        </Section>
      )}

      {request.court ? (
        <Section label={t('request.detail.court')}>
          <ListItem
            title={request.court.name}
            subtitle={request.court.district}
            divider={false}
            onPress={() =>
              router.push({ pathname: '/court/[id]', params: { id: request.court!.id } })
            }
          />
        </Section>
      ) : null}

      {request.to_user === null || request.level_min || request.level_max ? (
        <Section label={t('request.detail.levels')}>
          <Text>
            {levelRangeLabel(request.level_min, request.level_max, t)}
            {request.district ? ` · ${request.district}` : ''}
          </Text>
        </Section>
      ) : null}

      {request.message ? (
        <Section label={t('request.detail.message')}>
          <Text>{request.message}</Text>
        </Section>
      ) : null}
    </Screen>
  );
}
