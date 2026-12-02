import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { CourtLines, Text } from '@/components/ui';
import { APP_NAME } from '@/lib/constants';
import type { Side } from '@/lib/score';
import { palette } from '@/theme';
import type { SetScore } from '@/types/domain';

/** Kartın ekrandaki mantıksal boyutu; paylaşılırken 1080×1920 (Stories) olarak çekilir. */
export const SCORE_CARD_SIZE = { width: 270, height: 480 } as const;
export const SCORE_CARD_EXPORT = { width: 1080, height: 1920 } as const;

export type ScoreCardTheme = 'court' | 'paper';

type ScoreCardProps = {
  ref?: React.Ref<React.ComponentRef<typeof View>>;
  theme: ScoreCardTheme;
  /** "a" satırı paylaşan oyuncu; skor onun tarafından verilir. */
  names: { a: string; b: string };
  sets: readonly SetScore[];
  /** Kazanan taraf; çiftler/antrenman ya da yarım kalan maçta yok. */
  winner?: Side;
  /** "Tekler maçı · Moda Tenis Kulübü" */
  subtitle: string;
  /** "24 Kasım 2026" */
  date: string;
};

// Kart her zaman aynı görünsün diye telefonun açık/koyu modundan bağımsız, açık paletten
// renk alır (paylaşılan görsel herkeste aynı).
const themes = {
  court: {
    background: palette.light.court,
    text: palette.light.onCourt,
    lines: palette.light.onCourt,
    linesOpacity: 0.3,
  },
  paper: {
    background: palette.light.background,
    text: palette.light.text,
    lines: palette.light.primary,
    linesOpacity: 0.25,
  },
} as const;

/** Soluk metin ve ayırıcılar: renk token'ının saydam hali (kodda ayrı renk yazılmaz). */
const MUTED = 0.62;
const RULE = 0.2;

function Rule({ color }: { color: string }) {
  return <View style={{ height: 1, backgroundColor: color, opacity: RULE }} />;
}

/**
 * Paylaşılabilir skor kartı (Strava'nın özet kartı gibi, ama tabela kimliğiyle): uygulama adı,
 * büyük sonuç başlığı, stadyum tabelası, tür/kort ve tarih. Kort çizgisi deseni arkada.
 */
export function ScoreCard({ ref, theme, names, sets, winner, subtitle, date }: ScoreCardProps) {
  const { t } = useTranslation();
  const colors = themes[theme];
  const headline =
    winner === 'a'
      ? t('scoreCard.won')
      : winner === 'b'
        ? t('scoreCard.lost')
        : t('scoreCard.played');

  return (
    <View
      ref={ref}
      collapsable={false}
      style={{
        width: SCORE_CARD_SIZE.width,
        height: SCORE_CARD_SIZE.height,
        backgroundColor: colors.background,
      }}
      className="overflow-hidden px-6 pb-7 pt-8"
    >
      {/* Kort çizimi başlıkla sonuç arasındaki boşlukta durur; metnin arkasına geçmez. */}
      <CourtLines
        fit="meet"
        color={colors.lines}
        opacity={colors.linesOpacity}
        strokeWidth={1.25}
        // Kart 480 yüksekliğinde: çizim 78'den başlar, 150 yüksekliğinde.
        className="bottom-[252px] left-6 right-6 top-[78px]"
      />

      <View className="flex-row items-center justify-between">
        <Text variant="numeric" style={{ color: colors.text, letterSpacing: 1 }}>
          {APP_NAME.toLocaleUpperCase('tr-TR')}
        </Text>
        {/* Tenis topu: kartın tek vurgusu. */}
        <View style={{ backgroundColor: palette.light.accent }} className="h-4 w-4 rounded-full" />
      </View>

      <View className="mt-auto gap-1">
        <Text variant="label" style={{ color: colors.text, opacity: MUTED }}>
          {t('scoreCard.label')}
        </Text>
        <Text variant="hero" style={{ color: colors.text }} numberOfLines={2}>
          {headline}
        </Text>
      </View>

      <View className="mt-5">
        <Rule color={colors.text} />
        {(['a', 'b'] as const).map((side) => {
          const lost = winner !== undefined && winner !== side;
          return (
            <React.Fragment key={side}>
              <View className="flex-row items-center gap-2 py-2">
                <View
                  className="h-2 w-2 rounded-full"
                  style={{
                    backgroundColor: winner === side ? palette.light.accent : 'transparent',
                  }}
                />
                <Text
                  variant="bodyStrong"
                  numberOfLines={1}
                  className="flex-1"
                  style={{ color: colors.text, opacity: lost ? MUTED : 1 }}
                >
                  {names[side]}
                </Text>
                {sets.map((set, index) => {
                  const own = set[side];
                  const other = set[side === 'a' ? 'b' : 'a'];
                  const tiebreak = set.tiebreak && own < other ? set.tiebreak[side] : undefined;
                  return (
                    <View key={index} className="flex-row justify-center" style={{ minWidth: 26 }}>
                      <Text
                        variant="numeric"
                        numberOfLines={1}
                        style={{
                          fontSize: 26,
                          lineHeight: 28,
                          color: colors.text,
                          opacity: own < other ? MUTED : 1,
                        }}
                      >
                        {own}
                      </Text>
                      {tiebreak === undefined ? null : (
                        <Text
                          variant="caption"
                          style={{
                            color: colors.text,
                            opacity: MUTED,
                            fontSize: 10,
                            lineHeight: 12,
                          }}
                        >
                          {tiebreak}
                        </Text>
                      )}
                    </View>
                  );
                })}
              </View>
              <Rule color={colors.text} />
            </React.Fragment>
          );
        })}
      </View>

      <View className="mt-4 gap-0.5">
        <Text variant="caption" numberOfLines={2} style={{ color: colors.text }}>
          {subtitle}
        </Text>
        <Text variant="caption" style={{ color: colors.text, opacity: MUTED }}>
          {date}
        </Text>
      </View>
    </View>
  );
}
