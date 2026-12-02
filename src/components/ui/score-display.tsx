import { useTranslation } from 'react-i18next';
import { View, type ViewProps } from 'react-native';

import { CourtLines } from '@/components/ui/court-lines';
import { Text } from '@/components/ui/text';
import type { Side } from '@/lib/score';
import { cn } from '@/lib/utils';
import { useThemeColors } from '@/theme';
import type { SetScore } from '@/types/domain';

type ScoreDisplayProps = ViewProps & {
  playerA: string;
  playerB: string;
  sets: readonly SetScore[];
  /** Sunucunun belirlediği kazanan; maç sürüyor veya onaysızsa verilmez. */
  winner?: Side;
  /** Tabelanın üstündeki kısa bağlam: kort, tarih. */
  caption?: string;
};

/** Stadyum tabelası: iki satır oyuncu, set sütunları dar ve kalın rakamlarla. */
function ScoreDisplay({
  playerA,
  playerB,
  sets,
  winner,
  caption,
  className,
  ...props
}: ScoreDisplayProps) {
  const { t } = useTranslation();
  const colors = useThemeColors();

  const summary = [
    caption,
    `${playerA} - ${playerB}`,
    ...sets.map((set, index) =>
      [
        t('score.setA11y', { set: index + 1, a: set.a, b: set.b }),
        set.tiebreak ? t('score.tiebreakA11y', set.tiebreak) : null,
      ]
        .filter(Boolean)
        .join(', '),
    ),
    winner ? t('score.winnerA11y', { name: winner === 'a' ? playerA : playerB }) : null,
  ]
    .filter(Boolean)
    .join('. ');

  const rows = [
    { side: 'a', name: playerA },
    { side: 'b', name: playerB },
  ] as const;

  return (
    <View
      accessible
      accessibilityLabel={summary}
      className={cn('overflow-hidden rounded-card-lg bg-court px-5 py-4', className)}
      {...props}
    >
      <CourtLines color={colors.onCourt} opacity={0.1} />
      {caption ? (
        <Text variant="label" className="mb-2 text-on-court/70">
          {caption}
        </Text>
      ) : null}
      {rows.map(({ side, name }, rowIndex) => {
        const dimmed = winner !== undefined && winner !== side;
        return (
          <View
            key={side}
            className={cn(
              'flex-row items-center gap-3 py-2',
              rowIndex === 0 && 'border-b border-on-court/20',
            )}
          >
            {/* Top işareti kazananı gösterir. */}
            <View className={cn('h-2.5 w-2.5 rounded-full', winner === side && 'bg-accent')} />
            <Text
              variant="subheading"
              numberOfLines={1}
              className={cn('flex-1 text-on-court', dimmed && 'text-on-court/60')}
            >
              {name}
            </Text>
            {sets.map((set, index) => {
              const own = set[side];
              const other = set[side === 'a' ? 'b' : 'a'];
              const lostTiebreak = set.tiebreak && own < other ? set.tiebreak[side] : undefined;
              return (
                // Maç tiebreak'inde iki basamak (10–8) sığsın diye sütun genişleyebilir.
                <View key={index} className="flex-row justify-center" style={{ minWidth: 36 }}>
                  <Text
                    variant="stat"
                    numberOfLines={1}
                    className={cn('text-on-court', own < other && 'text-on-court/50')}
                  >
                    {own}
                  </Text>
                  {lostTiebreak === undefined ? null : (
                    <Text variant="numeric" className="text-[14px] leading-[16px] text-on-court/60">
                      {lostTiebreak}
                    </Text>
                  )}
                </View>
              );
            })}
          </View>
        );
      })}
    </View>
  );
}

export { ScoreDisplay };
export type { ScoreDisplayProps };
