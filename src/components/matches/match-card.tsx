import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import type { Match } from '@/api/matches';
import { formatProposedTime } from '@/components/requests/format';
import { Avatar, Badge, PressableScale, Text, type BadgeTone } from '@/components/ui';
import { useAvatarUrl } from '@/hooks/use-avatar-url';
import { effectiveMatchStatus, matchAction, sides } from '@/lib/match-groups';
import { flipScore, parseScore, scoreText } from '@/lib/score';

type MatchCardProps = {
  match: Match;
  me: string;
  onPress: () => void;
};

/** Maç satırı: rakip, tür ve kort, saat ya da skor, durum. */
export function MatchCard({ match, me, onPress }: MatchCardProps) {
  const { t } = useTranslation();
  const { mine, opponent } = sides(match, me);
  const avatarUrl = useAvatarUrl(opponent?.avatar_url);
  const name = opponent?.full_name ?? t('match.hiddenPerson');
  const status = effectiveMatchStatus(match);
  const action = matchAction(match, me);

  const sets = parseScore(match.score);
  const ownSets = mine === 'a' ? sets : flipScore(sets);
  const score = ownSets.length > 0 ? scoreText(ownSets) : null;

  const badge: { tone: BadgeTone; label: string } = (() => {
    if (action === 'enter') return { tone: 'accent', label: t('match.card.enter') };
    if (action === 'respond') return { tone: 'accent', label: t('match.card.respond') };
    if (action === 'waiting') return { tone: 'neutral', label: t('match.card.waiting') };
    if (status === 'completed') {
      if (match.unfinished) return { tone: 'neutral', label: t('match.card.unfinished') };
      if (!match.winner) return { tone: 'neutral', label: t('match.card.played') };
      return match.winner === me
        ? { tone: 'success', label: t('match.card.won') }
        : { tone: 'neutral', label: t('match.card.lost') };
    }
    if (status === 'scheduled') return { tone: 'primary', label: t('match.status.scheduled') };
    return {
      tone: status === 'disputed' ? 'danger' : 'neutral',
      label: t(`match.status.${status}`),
    };
  })();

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
          <Badge tone={badge.tone} label={badge.label} />
        </View>
        <Text variant="caption" numberOfLines={1}>
          {[t(`request.type.${match.type}`), match.court?.name].filter(Boolean).join(' · ')}
        </Text>
        <View className="flex-row items-baseline justify-between gap-2">
          <Text variant="bodyMedium" numberOfLines={1}>
            {formatProposedTime(match.scheduled_at, t)}
          </Text>
          {score ? (
            <Text variant="numeric" accessibilityLabel={score}>
              {score}
            </Text>
          ) : null}
        </View>
      </View>
    </PressableScale>
  );
}
