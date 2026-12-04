import { router, useLocalSearchParams } from 'expo-router';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { MatchError } from '@/api/matches';
import { formatProposedTime } from '@/components/requests/format';
import { LoadError } from '@/components/system/load-error';
import { Screen } from '@/components/system/screen';
import { ScreenHeader } from '@/components/system/screen-header';
import {
  Button,
  Chip,
  EmptyState,
  ScoreDisplay,
  ScorePicker,
  ScoreStepper,
  Skeleton,
  Text,
} from '@/components/ui';
import { useMatch, useMyEloHistory, useSubmitResult } from '@/hooks/use-matches';
import { useUser } from '@/hooks/use-session';
import { haptics } from '@/lib/haptics';
import { matchAction, sides } from '@/lib/match-groups';
import {
  checkScore,
  eloDelta,
  eloKFactor,
  parseScore,
  setOutcome,
  toServerScore,
} from '@/lib/score';
import type { SetScore } from '@/types/domain';

type Pair = { a: number; b: number };
type ThirdMode = 'set' | 'matchTiebreak';

const EMPTY: Pair = { a: 0, b: 0 };
const SET_MAX = 7;
const TIEBREAK_MAX = 30;

/** Giriş durumu: üç set, her birinin tiebreak'i ve üçüncü setin biçimi. */
type Draft = {
  games: [Pair, Pair, Pair];
  tiebreaks: [Pair, Pair, Pair];
  third: ThirdMode;
};

function emptyDraft(): Draft {
  return { games: [EMPTY, EMPTY, EMPTY], tiebreaks: [EMPTY, EMPTY, EMPTY], third: 'set' };
}

/** Önceden girilmiş skoru (düzeltme) taslağa çevirir. */
function draftFrom(sets: readonly SetScore[]): Draft {
  const draft = emptyDraft();
  sets.slice(0, 3).forEach((set, index) => {
    draft.games[index] = { a: set.a, b: set.b };
    if (set.tiebreak) draft.tiebreaks[index] = set.tiebreak;
    if (set.matchTiebreak) draft.third = 'matchTiebreak';
  });
  return draft;
}

function isSevenSix({ a, b }: Pair) {
  return Math.max(a, b) === 7 && Math.min(a, b) === 6;
}

function toSet(games: Pair, tiebreak: Pair, matchTiebreak = false): SetScore {
  if (matchTiebreak) return { ...games, matchTiebreak: true };
  return isSevenSix(games) ? { ...games, tiebreak } : { ...games };
}

/** İlk iki set birer birer paylaşıldı mı (üçüncü set gerekir). */
function isSplit(first: SetScore, second: SetScore) {
  const one = setOutcome(first);
  const two = setOutcome(second);
  return (one === 'a' || one === 'b') && (two === 'a' || two === 'b') && one !== two;
}

/** Taslaktan gönderilecek setler; yarım kalan maçta sondaki 0–0 setler atılır. */
function buildSets(draft: Draft, unfinished: boolean): SetScore[] {
  const first = toSet(draft.games[0], draft.tiebreaks[0]);
  const second = toSet(draft.games[1], draft.tiebreaks[1]);
  const sets = [first, second];
  if (isSplit(first, second)) {
    sets.push(toSet(draft.games[2], draft.tiebreaks[2], draft.third === 'matchTiebreak'));
  }
  if (!unfinished) return sets;
  while (sets.length > 0 && sets[sets.length - 1]!.a === 0 && sets[sets.length - 1]!.b === 0) {
    sets.pop();
  }
  return sets;
}

function formatDelta(delta: number): string {
  if (delta > 0) return `+${delta}`;
  if (delta < 0) return `−${Math.abs(delta)}`;
  return '0';
}

type StepperPairProps = {
  names: { a: string; b: string };
  values: Pair;
  max: number;
  /** Ekran okuyucu etiketinin başı, ör. "Tiebreak". */
  labelPrefix?: string;
  emphasis?: (side: 'a' | 'b') => 'win' | 'lose' | 'none';
  onChange: (side: 'a' | 'b', value: number) => void;
};

/** Tiebreak puanları için yan yana iki sayaç (0–7 çipleri yetmez); üstlerinde oyuncu adı. */
function StepperPair({ names, values, max, labelPrefix, emphasis, onChange }: StepperPairProps) {
  const { t } = useTranslation();
  return (
    <View className="flex-row items-start">
      {(['a', 'b'] as const).map((side) => (
        <View key={side} className="flex-1 items-center gap-1 px-1">
          <Text variant="label" numberOfLines={1}>
            {names[side]}
          </Text>
          <ScoreStepper
            value={values[side]}
            max={max}
            emphasis={emphasis?.(side)}
            onChange={(value) => onChange(side, value)}
            label={[labelPrefix, names[side], String(values[side])].filter(Boolean).join(', ')}
            decreaseLabel={t('match.score.decrease', { name: names[side] })}
            increaseLabel={t('match.score.increase', { name: names[side] })}
          />
        </View>
      ))}
    </View>
  );
}

export default function MatchScoreScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const user = useUser();
  const me = user?.id ?? '';
  const { data: match, isPending, isError, refetch } = useMatch(id);
  const elo = useMyEloHistory(match?.type === 'singles');
  const submit = useSubmitResult();

  const existing = React.useMemo(() => parseScore(match?.score), [match?.score]);
  const [draft, setDraft] = React.useState<Draft>(() => draftFrom(existing));
  const [unfinished, setUnfinished] = React.useState(Boolean(match?.unfinished));
  // Çiftler ve antrenmanda skor isteğe bağlı: daha önce girildiyse açık başlar.
  const [withScore, setWithScore] = React.useState(existing.length > 0);
  const [touched, setTouched] = React.useState(existing.length > 0);

  // Maç önbellekte yoksa skor sonradan gelir; o zaman taslak bir kez doldurulur.
  const seeded = React.useRef(existing.length > 0);
  React.useEffect(() => {
    if (seeded.current || existing.length === 0) return;
    seeded.current = true;
    setDraft(draftFrom(existing));
    setUnfinished(Boolean(match?.unfinished));
    setWithScore(true);
    setTouched(true);
  }, [existing, match?.unfinished]);

  const header = <ScreenHeader title={t('match.score.title')} onBack={() => router.back()} />;

  if (isPending) {
    return (
      <Screen header={header}>
        <View className="gap-4" testID="score-loading">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </View>
      </Screen>
    );
  }
  const action = match ? matchAction(match, me) : null;
  if (isError) {
    return (
      <Screen header={header}>
        <LoadError onRetry={() => void refetch()} />
      </Screen>
    );
  }

  if (!match || (action !== 'enter' && action !== 'waiting') || match.no_show_user) {
    return (
      <Screen header={header}>
        <EmptyState
          title={t('match.notFound.title')}
          description={t('match.failure.notAwaiting')}
          action={{ label: t('common.back'), variant: 'outline', onPress: () => router.back() }}
        />
      </Screen>
    );
  }

  const { mine, me: myProfile, opponent } = sides(match, me);
  const myName = myProfile?.full_name ?? '';
  const otherName = opponent?.full_name ?? t('match.hiddenPerson');
  const names = { a: mine === 'a' ? myName : otherName, b: mine === 'b' ? myName : otherName };
  const singles = match.type === 'singles';
  const scoring = singles || withScore;

  const sets = buildSets(draft, unfinished);
  const check = checkScore(sets, unfinished);
  const ready = !scoring || check.ok;

  const myDelta =
    singles && !unfinished && check.ok && check.winner && myProfile && opponent
      ? eloDelta(
          myProfile.elo,
          opponent.elo,
          check.winner === mine,
          eloKFactor(elo.data?.length ?? 0),
        )
      : null;

  const failure =
    submit.error instanceof MatchError
      ? t(`match.failure.${submit.error.reason}`)
      : submit.error
        ? t('match.failure.unknown')
        : null;

  const update = (
    index: 0 | 1 | 2,
    kind: 'games' | 'tiebreaks',
    side: 'a' | 'b',
    value: number,
  ) => {
    setTouched(true);
    setDraft((current) => {
      const next = { ...current, [kind]: [...current[kind]] } as Draft;
      next[kind][index] = { ...current[kind][index], [side]: value };
      return next;
    });
  };

  const send = () =>
    submit.mutate(
      {
        matchId: match.id,
        score: scoring && sets.length > 0 ? toServerScore(sets) : null,
        unfinished: scoring && unfinished,
      },
      {
        onSuccess: () => {
          haptics.success();
          router.back();
        },
      },
    );

  const setRows = ([0, 1, 2] as const).filter(
    (index) => index < 2 || isSplit(sets[0] ?? toSet(EMPTY, EMPTY), sets[1] ?? toSet(EMPTY, EMPTY)),
  );

  const footer = (
    <>
      {failure ? (
        <Text variant="caption" accessibilityLiveRegion="polite" className="text-danger">
          {failure}
        </Text>
      ) : null}
      <Button
        variant="accent"
        size="lg"
        label={scoring ? t('match.score.submit') : t('match.score.submitPlayed')}
        disabled={!ready}
        loading={submit.isPending}
        onPress={send}
      />
    </>
  );

  return (
    <Screen scroll header={header} footer={footer}>
      <Text variant="caption">
        {[t(`request.type.${match.type}`), formatProposedTime(match.scheduled_at, t)].join(' · ')}
      </Text>

      {!singles ? (
        <View className="gap-2">
          <Text className="text-text-muted">{t('match.score.optionalHint')}</Text>
          <View className="flex-row flex-wrap gap-2">
            <Chip
              label={withScore ? t('match.score.removeScore') : t('match.score.addScore')}
              selected={withScore}
              onPress={() => setWithScore((value) => !value)}
            />
          </View>
        </View>
      ) : null}

      {scoring ? (
        <>
          <Text variant="caption">{t('match.score.hint')}</Text>
          {setRows.map((index) => {
            const isThird = index === 2;
            const matchTiebreak = isThird && draft.third === 'matchTiebreak';
            const games = draft.games[index];
            const outcome = setOutcome(toSet(games, draft.tiebreaks[index], matchTiebreak));
            const emphasis = (side: 'a' | 'b') =>
              outcome === side ? 'win' : outcome === 'a' || outcome === 'b' ? 'lose' : 'none';
            return (
              <View key={index} className="gap-3 border-t border-line pt-4">
                <Text variant="label">
                  {matchTiebreak
                    ? t('match.score.matchTiebreak')
                    : t('match.score.set', { set: index + 1 })}
                </Text>
                {isThird ? (
                  <View className="gap-2">
                    <Text variant="caption">{t('match.score.thirdSetQuestion')}</Text>
                    <View className="flex-row flex-wrap gap-2">
                      <Chip
                        label={t('match.score.thirdSet')}
                        selected={draft.third === 'set'}
                        onPress={() => setDraft((current) => ({ ...current, third: 'set' }))}
                      />
                      <Chip
                        label={t('match.score.matchTiebreak')}
                        selected={draft.third === 'matchTiebreak'}
                        onPress={() =>
                          setDraft((current) => ({ ...current, third: 'matchTiebreak' }))
                        }
                      />
                    </View>
                  </View>
                ) : null}
                {matchTiebreak ? (
                  <StepperPair
                    names={names}
                    values={games}
                    max={TIEBREAK_MAX}
                    emphasis={emphasis}
                    onChange={(side, value) => update(index, 'games', side, value)}
                  />
                ) : (
                  (['a', 'b'] as const).map((side) => (
                    <ScorePicker
                      key={side}
                      label={names[side]}
                      value={games[side]}
                      max={SET_MAX}
                      emphasis={emphasis(side)}
                      onChange={(value) => update(index, 'games', side, value)}
                    />
                  ))
                )}
                {!matchTiebreak && isSevenSix(games) ? (
                  <View className="gap-2 rounded-card bg-surface-muted py-3">
                    <Text variant="label" className="text-center">
                      {t('match.score.tiebreak')}
                    </Text>
                    <StepperPair
                      names={names}
                      values={draft.tiebreaks[index]}
                      max={TIEBREAK_MAX}
                      labelPrefix={t('match.score.tiebreak')}
                      onChange={(side, value) => update(index, 'tiebreaks', side, value)}
                    />
                  </View>
                ) : null}
              </View>
            );
          })}

          <View className="gap-2 border-t border-line pt-4">
            <View className="flex-row flex-wrap gap-2">
              <Chip
                label={t('match.score.unfinished')}
                selected={unfinished}
                onPress={() => {
                  setTouched(true);
                  setUnfinished((value) => !value);
                }}
              />
            </View>
            <Text variant="caption">{t('match.score.unfinishedHint')}</Text>
          </View>

          {check.ok && sets.length > 0 ? (
            <View className="gap-2">
              <ScoreDisplay
                playerA={names.a}
                playerB={names.b}
                sets={sets}
                winner={check.winner ?? undefined}
              />
              {check.winner && singles ? (
                <Text variant="bodyStrong">
                  {t('match.score.previewWinner', { name: names[check.winner] })}
                </Text>
              ) : null}
              {myDelta !== null ? (
                <Text variant="numeric">
                  {t('match.score.previewElo', { delta: formatDelta(myDelta) })}
                </Text>
              ) : null}
            </View>
          ) : touched && !check.ok ? (
            <Text variant="caption" accessibilityLiveRegion="polite" className="text-danger">
              {t(`match.score.problem.${check.reason}`)}
            </Text>
          ) : null}
        </>
      ) : null}
    </Screen>
  );
}
