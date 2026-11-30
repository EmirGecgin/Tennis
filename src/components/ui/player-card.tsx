import { View } from 'react-native';

import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { CourtLines } from '@/components/ui/court-lines';
import { LevelBadge } from '@/components/ui/level-badge';
import { ListItem } from '@/components/ui/list-item';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Text } from '@/components/ui/text';
import { TrustBadge } from '@/components/ui/trust-badge';
import { useThemeColors } from '@/theme';
import type { SelfLevel } from '@/types/domain';

type PlayerCardProps = {
  name: string;
  avatarUrl?: string | null;
  district: string;
  level: SelfLevel;
  elo: number;
  trustScore: number;
  /** Ortak müsaitlik gibi tek satırlık bilgi. */
  availability?: string;
  onPress?: () => void;
} & (
  | { variant: 'featured'; actionLabel: string; onAction: () => void }
  | { variant?: 'compact'; actionLabel?: never; onAction?: never }
);

/** Listede bir öne çıkan büyük kart, altında kompakt satırlar (ROADMAP 5.3). */
function PlayerCard(props: PlayerCardProps) {
  const { name, avatarUrl, district, level, elo, trustScore, availability, onPress } = props;
  const colors = useThemeColors();
  const subtitle = [district, availability].filter(Boolean).join(' · ');

  if (props.variant !== 'featured') {
    return (
      <ListItem
        title={name}
        subtitle={subtitle}
        onPress={onPress}
        leading={<Avatar name={name} uri={avatarUrl} />}
        trailing={
          <View className="items-end">
            <Text variant="numeric">{elo}</Text>
            <TrustBadge compact score={trustScore} className="self-end bg-transparent px-0 py-0" />
          </View>
        }
      />
    );
  }

  return (
    <Card variant="feature" padded={false}>
      <PressableScale
        accessibilityRole={onPress ? 'button' : undefined}
        onPress={onPress}
        disabled={!onPress}
      >
        <View className="h-28 justify-end overflow-hidden bg-court px-4 pb-3">
          <CourtLines
            fit="meet"
            color={colors.onCourt}
            opacity={0.26}
            className="-right-16 bottom-3 left-[48%] top-3"
          />
          <Text variant="title" numberOfLines={1} className="text-on-court">
            {name}
          </Text>
        </View>
        <View className="flex-row gap-3 p-4">
          <Avatar name={name} uri={avatarUrl} size="lg" />
          <View className="flex-1 gap-2">
            <Text variant="caption">{subtitle}</Text>
            <LevelBadge level={level} elo={elo} />
            <TrustBadge score={trustScore} />
          </View>
        </View>
      </PressableScale>
      <View className="px-4 pb-4">
        <Button variant="accent" label={props.actionLabel} onPress={props.onAction} />
      </View>
    </Card>
  );
}

export { PlayerCard };
export type { PlayerCardProps };
