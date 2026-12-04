import { router, useLocalSearchParams } from 'expo-router';
import { Share2 } from 'lucide-react-native';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { SCORE_CARD_SIZE, ScoreCard, type ScoreCardTheme } from '@/components/matches/score-card';
import { formatLongDate } from '@/components/requests/format';
import { LoadError } from '@/components/system/load-error';
import { Screen } from '@/components/system/screen';
import { ScreenHeader } from '@/components/system/screen-header';
import { Button, EmptyState, SegmentedControl, Skeleton, Text } from '@/components/ui';
import { useMatch } from '@/hooks/use-matches';
import { useUser } from '@/hooks/use-session';
import { haptics } from '@/lib/haptics';
import { sides } from '@/lib/match-groups';
import { flipScore, parseScore, scoreText, type Side } from '@/lib/score';
import { ShareUnavailableError, shareScoreCard } from '@/lib/share-card';

export default function MatchShareScreen() {
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const user = useUser();
  const me = user?.id ?? '';
  const { data: match, isPending, isError, refetch } = useMatch(id);
  const card = React.useRef<React.ComponentRef<typeof View>>(null);
  const [theme, setTheme] = React.useState<ScoreCardTheme>('court');
  const [sharing, setSharing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const header = <ScreenHeader title={t('scoreCard.title')} onBack={() => router.back()} />;

  if (isPending) {
    return (
      <Screen header={header}>
        <Skeleton className="h-96" />
      </Screen>
    );
  }

  if (isError) {
    return (
      <Screen header={header}>
        <LoadError onRetry={() => void refetch()} />
      </Screen>
    );
  }

  const sets = match ? parseScore(match.score) : [];
  if (!match || match.status !== 'completed' || sets.length === 0) {
    return (
      <Screen header={header}>
        <EmptyState
          title={t('scoreCard.notReady.title')}
          description={t('scoreCard.notReady.description')}
          action={{ label: t('common.back'), variant: 'outline', onPress: () => router.back() }}
        />
      </Screen>
    );
  }

  // Kartta paylaşan oyuncu üst satırda; skor onun tarafından.
  const { mine, me: myProfile, opponent } = sides(match, me);
  const ownSets = mine === 'a' ? sets : flipScore(sets);
  const names = {
    a: myProfile?.full_name ?? '',
    b: opponent?.full_name ?? t('match.hiddenPerson'),
  };
  const winner: Side | undefined =
    match.winner === null ? undefined : match.winner === me ? 'a' : 'b';
  const subtitle = [t(`request.type.${match.type}`), match.court?.name].filter(Boolean).join(' · ');
  const date = formatLongDate(match.scheduled_at, t);

  const share = async () => {
    setError(null);
    setSharing(true);
    try {
      await shareScoreCard(card, t('scoreCard.title'));
      haptics.success();
    } catch (cause) {
      setError(
        cause instanceof ShareUnavailableError
          ? t('scoreCard.unavailable')
          : t('scoreCard.shareError'),
      );
    } finally {
      setSharing(false);
    }
  };

  return (
    <Screen
      scroll
      header={header}
      footer={
        <>
          {error ? (
            <Text variant="caption" accessibilityLiveRegion="polite" className="text-danger">
              {error}
            </Text>
          ) : null}
          <Button
            variant="accent"
            size="lg"
            icon={Share2}
            label={t('scoreCard.share')}
            loading={sharing}
            onPress={() => void share()}
          />
        </>
      }
    >
      <SegmentedControl
        segments={[
          { value: 'court', label: t('scoreCard.theme.court') },
          { value: 'paper', label: t('scoreCard.theme.paper') },
        ]}
        value={theme}
        onChange={setTheme}
      />
      <View
        className="items-center"
        accessible
        accessibilityRole="image"
        accessibilityLabel={t('scoreCard.a11y', {
          summary: [names.a, names.b, scoreText(ownSets)].join(', '),
        })}
      >
        {/* Kart sabit boyutta çizilir; çekim 1080×1920'ye ölçekler. */}
        <View
          className="overflow-hidden rounded-card border border-line"
          style={{ width: SCORE_CARD_SIZE.width, height: SCORE_CARD_SIZE.height }}
        >
          <ScoreCard
            ref={card}
            theme={theme}
            names={names}
            sets={ownSets}
            winner={winner}
            subtitle={subtitle}
            date={date}
          />
        </View>
      </View>
      <Text variant="caption" className="text-center">
        {t('scoreCard.hint')}
      </Text>
    </Screen>
  );
}
