import { router, useLocalSearchParams } from 'expo-router';
import { Ban, MoreHorizontal, Share2, UserX } from 'lucide-react-native';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { MatchError, type Match } from '@/api/matches';
import { WinCelebration } from '@/components/matches/win-celebration';
import { formatProposedTime } from '@/components/requests/format';
import { Screen } from '@/components/system/screen';
import { ScreenHeader } from '@/components/system/screen-header';
import {
  Avatar,
  Badge,
  Button,
  EmptyState,
  Icon,
  Input,
  LevelBadge,
  ListItem,
  PressableScale,
  ScoreDisplay,
  Sheet,
  Skeleton,
  Text,
  type BadgeTone,
  type SheetRef,
} from '@/components/ui';
import { useAvatarUrl } from '@/hooks/use-avatar-url';
import { useConversationIdForRequest } from '@/hooks/use-chat';
import {
  useCancelMatch,
  useMatch,
  useMatchesRealtime,
  useMyEloHistory,
  useReportNoShow,
  useRespondToResult,
} from '@/hooks/use-matches';
import { useUser } from '@/hooks/use-session';
import { haptics } from '@/lib/haptics';
import {
  autoConfirmAt,
  canReportNoShow,
  effectiveMatchStatus,
  isLateCancel,
  matchAction,
  sides,
} from '@/lib/match-groups';
import { parseScore, type Side } from '@/lib/score';

function Section({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View className="gap-2">
      <Text variant="label">{label}</Text>
      {children}
    </View>
  );
}

const statusTone: Record<Match['status'], BadgeTone> = {
  scheduled: 'primary',
  awaiting_result: 'accent',
  completed: 'success',
  disputed: 'danger',
  no_show: 'neutral',
  cancelled: 'neutral',
};

export default function MatchDetailScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const user = useUser();
  const me = user?.id ?? '';
  const { data: match, isPending, isError, refetch } = useMatch(id);
  useMatchesRealtime(true);
  const chatId = useConversationIdForRequest(match?.request_id ?? undefined, Boolean(match));
  const elo = useMyEloHistory(match?.status === 'completed' && match.type === 'singles');
  const respond = useRespondToResult();
  const noShow = useReportNoShow();
  const cancel = useCancelMatch();

  const menu = React.useRef<SheetRef>(null);
  const noShowSheet = React.useRef<SheetRef>(null);
  const cancelSheet = React.useRef<SheetRef>(null);
  const disputeSheet = React.useRef<SheetRef>(null);
  const [reason, setReason] = React.useState('');

  const opponentProfile = match ? sides(match, me).opponent : null;
  const avatarUrl = useAvatarUrl(opponentProfile?.avatar_url);

  const header = (action?: React.ReactNode) => (
    <ScreenHeader title={t('match.title')} onBack={() => router.back()} action={action} />
  );

  if (isPending) {
    return (
      <Screen header={header()}>
        <View className="gap-4" testID="match-loading">
          <Skeleton className="h-16" />
          <Skeleton className="h-40" />
        </View>
      </Screen>
    );
  }
  if (isError || !match) {
    return (
      <Screen header={header()}>
        {isError ? (
          <EmptyState
            title={t('matches.matchesError.title')}
            description={t('matches.matchesError.description')}
            action={{ label: t('common.retry'), onPress: () => void refetch() }}
          />
        ) : (
          <EmptyState
            title={t('match.notFound.title')}
            description={t('match.notFound.description')}
            action={{ label: t('common.back'), variant: 'outline', onPress: () => router.back() }}
          />
        )}
      </Screen>
    );
  }

  const { mine, me: myProfile, opponent, opponentId } = sides(match, me);
  const name = opponent?.full_name ?? t('match.hiddenPerson');
  const myName = myProfile?.full_name ?? '';
  const status = effectiveMatchStatus(match);
  const action = matchAction(match, me);
  const isNoShowReport = match.no_show_user !== null;
  const sets = parseScore(match.score);
  const winnerSide: Side | undefined =
    match.winner === null ? undefined : match.winner === match.player_a ? 'a' : 'b';
  const nameA = (mine === 'a' ? myName : name) || t('match.hiddenPerson');
  const nameB = (mine === 'b' ? myName : name) || t('match.hiddenPerson');
  const myEloChange = elo.data?.find((point) => point.match_id === match.id);
  const showNoShow = canReportNoShow(match, me);
  const showCancel = status === 'scheduled';

  const anyError = respond.error ?? noShow.error ?? cancel.error;
  const failure =
    anyError instanceof MatchError
      ? t(`match.failure.${anyError.reason}`)
      : anyError
        ? t('match.failure.unknown')
        : null;

  const resetErrors = () => {
    respond.reset();
    noShow.reset();
    cancel.reset();
  };

  const openChat = () => {
    if (chatId.data) router.push({ pathname: '/chat/[id]', params: { id: chatId.data } });
  };
  const openScore = () => {
    resetErrors();
    router.push({ pathname: '/match/[id]/score', params: { id: match.id } });
  };
  const confirm = () =>
    respond.mutate(
      { matchId: match.id, action: 'confirm' },
      { onSuccess: () => haptics.success() },
    );
  const sendDispute = () =>
    respond.mutate(
      { matchId: match.id, action: 'dispute', reason },
      {
        onSuccess: () => {
          haptics.tap();
          disputeSheet.current?.dismiss();
        },
      },
    );

  // Durum açıklaması ve ana eylemler -------------------------------------------------
  const note: string | null = (() => {
    if (status === 'scheduled') return t('match.detail.upcoming');
    if (action === 'enter') {
      return match.type === 'singles'
        ? t('match.detail.enterHint')
        : t('match.detail.enterHintOptional');
    }
    if (action === 'waiting') {
      if (isNoShowReport) return t('match.detail.waitingNoShow', { name });
      const at = autoConfirmAt(match);
      return t('match.detail.waiting', {
        name,
        when: at ? formatProposedTime(at.toISOString(), t) : '',
      });
    }
    if (action === 'respond') {
      if (isNoShowReport) return t('match.detail.respondNoShow', { name });
      return sets.length > 0
        ? t('match.detail.respondScore', { name })
        : t('match.detail.respondPlayed', { name });
    }
    if (status === 'disputed') return t('match.detail.disputed');
    if (status === 'no_show') {
      const absent = match.no_show_user === me ? myName : name;
      return t('match.detail.noShowFinal', { name: absent });
    }
    if (status === 'cancelled') {
      if (!match.cancelled_by) return t('match.detail.cancelledAuto');
      return t('match.detail.cancelledBy', {
        name: match.cancelled_by === me ? myName : name,
      });
    }
    if (status === 'completed') {
      if (match.unfinished) return t('match.detail.completedUnfinished');
      if (match.type !== 'singles') return t('match.detail.completedPlayed');
      if (!match.confirmed_by) return t('match.detail.autoConfirmed');
    }
    return null;
  })();

  const footer = (() => {
    const error = failure ? (
      <Text variant="caption" accessibilityLiveRegion="polite" className="text-danger">
        {failure}
      </Text>
    ) : null;
    if (action === 'enter') {
      return (
        <>
          {error}
          <Button
            variant="accent"
            size="lg"
            label={t('match.detail.enterScore')}
            onPress={openScore}
          />
        </>
      );
    }
    if (action === 'respond') {
      return (
        <>
          {error}
          <Button
            variant="accent"
            size="lg"
            label={isNoShowReport ? t('match.detail.acceptNoShow') : t('match.detail.confirm')}
            loading={respond.isPending && respond.variables?.action === 'confirm'}
            onPress={confirm}
          />
          <Button
            variant="ghostDanger"
            label={t('match.detail.dispute')}
            onPress={() => {
              resetErrors();
              disputeSheet.current?.present();
            }}
          />
        </>
      );
    }
    if (action === 'waiting' && !isNoShowReport) {
      return (
        <>
          {error}
          <Button variant="outline" label={t('match.detail.editScore')} onPress={openScore} />
        </>
      );
    }
    const canShare = status === 'completed' && sets.length > 0;
    if (canShare || chatId.data) {
      return (
        <>
          {error}
          {canShare ? (
            <Button
              variant="accent"
              size="lg"
              icon={Share2}
              label={t('match.detail.shareCard')}
              onPress={() =>
                router.push({ pathname: '/match/[id]/share', params: { id: match.id } })
              }
            />
          ) : null}
          {chatId.data ? (
            <Button variant="outline" label={t('match.detail.goToChat')} onPress={openChat} />
          ) : null}
        </>
      );
    }
    return error ?? undefined;
  })();

  const menuButton =
    showNoShow || showCancel ? (
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={t('match.detail.more')}
        onPress={() => menu.current?.present()}
        className="h-11 w-11 items-center justify-center"
      >
        <Icon as={MoreHorizontal} size={24} />
      </PressableScale>
    ) : undefined;

  return (
    <View className="flex-1">
      <Screen scroll header={header(menuButton)} footer={footer}>
        <PressableScale
          accessibilityRole="button"
          disabled={!opponentId || !opponent}
          onPress={() =>
            opponentId && router.push({ pathname: '/player/[id]', params: { id: opponentId } })
          }
          className="flex-row items-center gap-3"
        >
          <Avatar name={name} uri={avatarUrl} size="lg" />
          <View className="flex-1 gap-1">
            <Text variant="heading" numberOfLines={2}>
              {t('match.vs', { name })}
            </Text>
            {opponent ? <LevelBadge level={opponent.self_level} elo={opponent.elo} /> : null}
          </View>
        </PressableScale>

        <View className="flex-row flex-wrap gap-2">
          <Badge tone={statusTone[status]} label={t(`match.status.${status}`)} />
          <Badge label={t(`request.type.${match.type}`)} />
        </View>

        {sets.length > 0 ? (
          <ScoreDisplay
            playerA={nameA}
            playerB={nameB}
            sets={sets}
            winner={status === 'completed' ? winnerSide : undefined}
            caption={formatProposedTime(match.scheduled_at, t)}
          />
        ) : (
          <View className="gap-1 rounded-card-lg bg-court p-5">
            <Text variant="label" className="text-on-court">
              {t('match.detail.when')}
            </Text>
            <Text variant="stat" className="text-on-court">
              {formatProposedTime(match.scheduled_at, t)}
            </Text>
          </View>
        )}

        {myEloChange ? (
          <Text variant="numeric" accessibilityLiveRegion="polite">
            {t('match.detail.eloChange', {
              delta: formatDelta(myEloChange.elo_after - myEloChange.elo_before),
            })}
          </Text>
        ) : null}

        {note ? <Text className="text-text-muted">{note}</Text> : null}
        {status === 'disputed' && match.dispute_reason ? (
          <Text variant="caption">
            {t('match.detail.disputeReason', { reason: match.dispute_reason })}
          </Text>
        ) : null}

        {match.court ? (
          <Section label={t('match.detail.court')}>
            <ListItem
              title={match.court.name}
              subtitle={match.court.district}
              divider={false}
              onPress={() =>
                router.push({ pathname: '/court/[id]', params: { id: match.court!.id } })
              }
            />
          </Section>
        ) : null}

        <Sheet ref={menu} title={t('match.detail.more')}>
          <View>
            {showNoShow ? (
              <ListItem
                title={t('match.detail.noShow')}
                leading={<Icon as={UserX} size={20} />}
                divider={showCancel}
                hideChevron
                onPress={() => {
                  menu.current?.dismiss();
                  resetErrors();
                  noShowSheet.current?.present();
                }}
              />
            ) : null}
            {showCancel ? (
              <ListItem
                title={t('match.detail.cancel')}
                leading={<Icon as={Ban} size={20} className="text-danger" />}
                divider={false}
                hideChevron
                onPress={() => {
                  menu.current?.dismiss();
                  resetErrors();
                  cancelSheet.current?.present();
                }}
              />
            ) : null}
          </View>
        </Sheet>

        <Sheet ref={noShowSheet} title={t('match.detail.noShowConfirm.title', { name })}>
          <Text className="text-text-muted">{t('match.detail.noShowConfirm.description')}</Text>
          {noShow.error ? (
            <Text variant="caption" accessibilityLiveRegion="polite" className="text-danger">
              {failure}
            </Text>
          ) : null}
          <Button
            variant="danger"
            label={t('match.detail.noShowConfirm.action')}
            loading={noShow.isPending}
            onPress={() =>
              noShow.mutate(match.id, {
                onSuccess: () => {
                  haptics.tap();
                  noShowSheet.current?.dismiss();
                },
              })
            }
          />
        </Sheet>

        <Sheet ref={cancelSheet} title={t('match.detail.cancelConfirm.title')}>
          <Text className="text-text-muted">
            {isLateCancel(match)
              ? t('match.detail.cancelConfirm.late')
              : t('match.detail.cancelConfirm.description')}
          </Text>
          {cancel.error ? (
            <Text variant="caption" accessibilityLiveRegion="polite" className="text-danger">
              {failure}
            </Text>
          ) : null}
          <View className="gap-2">
            <Button
              variant="danger"
              label={t('match.detail.cancelConfirm.action')}
              loading={cancel.isPending}
              onPress={() =>
                cancel.mutate(match.id, {
                  onSuccess: () => {
                    haptics.tap();
                    cancelSheet.current?.dismiss();
                  },
                })
              }
            />
            <Button
              variant="ghost"
              label={t('match.detail.cancelConfirm.keep')}
              onPress={() => cancelSheet.current?.dismiss()}
            />
          </View>
        </Sheet>

        <Sheet ref={disputeSheet} title={t('match.detail.disputeSheet.title')}>
          <Input
            label={t('match.detail.dispute')}
            placeholder={t('match.detail.disputeSheet.placeholder')}
            value={reason}
            onChangeText={setReason}
            maxLength={500}
            multiline
            className="h-28 py-3"
            textAlignVertical="top"
            error={
              respond.error instanceof MatchError && respond.variables?.action === 'dispute'
                ? (failure ?? undefined)
                : undefined
            }
          />
          <Button
            variant="danger"
            label={t('match.detail.disputeSheet.action')}
            disabled={reason.trim().length === 0}
            loading={respond.isPending && respond.variables?.action === 'dispute'}
            onPress={sendDispute}
          />
        </Sheet>
      </Screen>
      <WinCelebration
        matchId={match.id}
        active={
          status === 'completed' &&
          match.type === 'singles' &&
          !match.unfinished &&
          match.winner === me
        }
        eloDelta={
          myEloChange ? formatDelta(myEloChange.elo_after - myEloChange.elo_before) : undefined
        }
      />
    </View>
  );
}

/** "+18", "−12" (tipografik eksi). */
function formatDelta(delta: number): string {
  if (delta > 0) return `+${delta}`;
  if (delta < 0) return `−${Math.abs(delta)}`;
  return '0';
}
