import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';

import { Avatar, PressableScale, Text } from '@/components/ui';
import { useAvatarUrl } from '@/hooks/use-avatar-url';
import type { RankedPlayer } from '@/lib/matchmaking';

function TonightCard({ ranked, onPress }: { ranked: RankedPlayer; onPress: () => void }) {
  const { player } = ranked;
  const avatarUrl = useAvatarUrl(player.avatar_url);
  const firstName = player.full_name.split(/\s+/)[0] ?? player.full_name;

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={player.full_name}
      onPress={onPress}
      className="w-24 items-center gap-2 rounded-card border border-line bg-surface px-2 py-3"
    >
      <Avatar name={player.full_name} uri={avatarUrl} />
      <Text variant="bodyStrong" numberOfLines={1}>
        {firstName}
      </Text>
      <Text variant="numeric">{player.elo}</Text>
    </PressableScale>
  );
}

/** Bu akşam boş olanlar: yatay kayan küçük kartlar (ROADMAP 5.3 "şeritler"). */
export function TonightStrip({
  players,
  onOpen,
}: {
  players: readonly RankedPlayer[];
  onOpen: (id: string) => void;
}) {
  const { t } = useTranslation();
  if (players.length === 0) return null;

  return (
    <View className="gap-3">
      <Text variant="heading">{t('discover.tonight')}</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        className="-mx-5"
        contentContainerClassName="gap-3 px-5"
      >
        {players.map((ranked) => (
          <TonightCard
            key={ranked.player.id}
            ranked={ranked}
            onPress={() => onOpen(ranked.player.id)}
          />
        ))}
      </ScrollView>
    </View>
  );
}
