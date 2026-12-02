import { useTranslation } from 'react-i18next';

import { playerSubtitle } from '@/components/players/player-text';
import { PlayerCard } from '@/components/ui';
import { useAvatarUrl } from '@/hooks/use-avatar-url';
import type { RankedPlayer } from '@/lib/matchmaking';

type PlayerRowProps = {
  ranked: RankedPlayer;
  onPress: () => void;
  featured?: { actionLabel: string; onAction: () => void };
};

/** Keşfet'teki oyuncu: öne çıkan büyük kart ya da kompakt satır. */
export function PlayerRow({ ranked, onPress, featured }: PlayerRowProps) {
  const { t } = useTranslation();
  const { player, common } = ranked;
  const avatarUrl = useAvatarUrl(player.avatar_url);
  const cardProps = {
    name: player.full_name,
    avatarUrl,
    district: playerSubtitle(player, common, t),
    level: player.self_level,
    elo: player.elo,
    trustScore: player.trust_score,
    onPress,
  };

  return featured ? (
    <PlayerCard
      {...cardProps}
      variant="featured"
      actionLabel={featured.actionLabel}
      onAction={featured.onAction}
    />
  ) : (
    <PlayerCard {...cardProps} />
  );
}
