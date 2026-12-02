import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import type { RecentMatch } from '@/api/matches';
import { formatProposedTime } from '@/components/requests/format';
import { EloChart, PressableScale, Skeleton, Text } from '@/components/ui';
import { useMyEloHistory, usePlayerStats, useRecentMatches } from '@/hooks/use-matches';
import { usePlayersByIds } from '@/hooks/use-players';
import { parseScore, scoreText } from '@/lib/score';
import { cn } from '@/lib/utils';

/** Grafikte gösterilen en fazla maç. */
const CHART_MATCHES = 20;

type MatchRecordProps = {
  userId: string;
  /** Kendi profilin: Elo grafiği görünür, maça dokununca detay açılır (karar 10). */
  own?: boolean;
};

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View className="flex-1 gap-0.5">
      <Text variant="stat" style={{ fontVariant: ['tabular-nums'] }}>
        {value}
      </Text>
      <Text variant="label">{label}</Text>
    </View>
  );
}

/** Profildeki maç özeti: galibiyet/mağlubiyet, Elo grafiği (yalnızca kendin) ve son maçlar. */
export function MatchRecord({ userId, own = false }: MatchRecordProps) {
  const { t } = useTranslation();
  const stats = usePlayerStats(userId);
  const recent = useRecentMatches(userId);
  const elo = useMyEloHistory(own);
  const opponents = usePlayersByIds(
    (recent.data ?? []).flatMap((match) => (match.opponent_id ? [match.opponent_id] : [])),
  );

  const history = (elo.data ?? []).slice(-CHART_MATCHES);
  const eloValues =
    history.length > 0 ? [history[0]!.elo_before, ...history.map((p) => p.elo_after)] : [];

  return (
    <View className="gap-4">
      <Text variant="heading">{t('record.title')}</Text>

      {stats.isPending ? (
        <Skeleton className="h-16" />
      ) : stats.data ? (
        <View className="gap-1">
          <View className="flex-row border-y border-line py-3">
            <Stat value={stats.data.wins} label={t('record.wins')} />
            <Stat value={stats.data.losses} label={t('record.losses')} />
            <Stat value={stats.data.played} label={t('record.played')} />
          </View>
          {stats.data.played > stats.data.wins + stats.data.losses ? (
            <Text variant="caption">{t('record.singlesOnly')}</Text>
          ) : null}
        </View>
      ) : null}

      {own ? (
        <View className="gap-2">
          <Text variant="label">{t('record.eloTitle')}</Text>
          {elo.isPending ? (
            <Skeleton className="h-28" />
          ) : eloValues.length > 1 ? (
            <EloChart
              values={eloValues}
              accessibilityLabel={t('record.eloA11y', {
                count: history.length,
                from: eloValues[0],
                to: eloValues[eloValues.length - 1],
              })}
            />
          ) : (
            <Text className="text-text-muted">{t('record.eloEmpty')}</Text>
          )}
        </View>
      ) : null}

      <View className="gap-1">
        <Text variant="label">{t('record.recent')}</Text>
        {recent.isPending ? (
          <View className="gap-2 pt-1">
            <Skeleton className="h-12" />
            <Skeleton className="h-12" />
          </View>
        ) : recent.isError ? (
          <Text className="text-text-muted">{t('record.error')}</Text>
        ) : !recent.data?.length ? (
          <Text className="text-text-muted">{own ? t('record.emptyOwn') : t('record.empty')}</Text>
        ) : (
          recent.data.map((match) => (
            <RecentRow
              key={match.match_id}
              match={match}
              opponentName={
                (match.opponent_id && opponents.data?.get(match.opponent_id)?.full_name) ||
                t('match.hiddenPerson')
              }
              onPress={
                own
                  ? () => router.push({ pathname: '/match/[id]', params: { id: match.match_id } })
                  : undefined
              }
            />
          ))
        )}
      </View>
    </View>
  );
}

type RecentRowProps = {
  match: RecentMatch;
  opponentName: string;
  onPress?: () => void;
};

function RecentRow({ match, opponentName, onPress }: RecentRowProps) {
  const { t } = useTranslation();
  const sets = parseScore(match.score);
  const score = sets.length > 0 ? scoreText(sets) : t('record.noScore');
  const result =
    match.won === null
      ? null
      : match.won
        ? { short: t('record.won'), a11y: t('record.wonA11y') }
        : { short: t('record.lost'), a11y: t('record.lostA11y') };

  return (
    <PressableScale
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={[
        result?.a11y,
        opponentName,
        formatProposedTime(match.played_at, t),
        match.unfinished ? t('match.card.unfinished') : t(`request.type.${match.type}`),
        score,
      ]
        .filter(Boolean)
        .join(', ')}
      disabled={!onPress}
      onPress={onPress}
      className="flex-row items-center gap-3 border-b border-line py-3"
    >
      {/* Sonuç işareti: kazanılan maç kort yeşili, kaybedilen nötr, sonuçsuz boş. */}
      <View
        className={cn(
          'h-8 w-8 items-center justify-center rounded-full',
          match.won === true && 'bg-primary',
          match.won === false && 'bg-surface-muted',
          match.won === null && 'border border-line',
        )}
      >
        {result ? (
          <Text variant="bodyStrong" className={match.won ? 'text-on-primary' : 'text-text-muted'}>
            {result.short}
          </Text>
        ) : null}
      </View>
      <View className="flex-1">
        <Text variant="bodyMedium" numberOfLines={1}>
          {opponentName}
        </Text>
        <Text variant="caption" numberOfLines={1}>
          {[
            formatProposedTime(match.played_at, t),
            match.unfinished ? t('match.card.unfinished') : t(`request.type.${match.type}`),
          ].join(' · ')}
        </Text>
      </View>
      <Text variant="numeric" className={cn(sets.length === 0 && 'text-text-muted')}>
        {score}
      </Text>
    </PressableScale>
  );
}
