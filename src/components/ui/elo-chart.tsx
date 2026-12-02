import * as React from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Stop } from 'react-native-svg';

import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';
import { useThemeColors } from '@/theme';

type EloChartProps = {
  /** Eskiden yeniye Elo değerleri (ilk değer, ilk maçtan önceki Elo). */
  values: readonly number[];
  height?: number;
  /** Ekran okuyucu özeti, ör. "Elo 1200'den 1235'e". */
  accessibilityLabel: string;
  className?: string;
};

const PAD_Y = 10;
const DOT = 4;
/** Son noktanın (yarıçap + kenar çizgisi) kırpılmaması için yatay iç boşluk. */
const PAD_X = DOT + 4;

/**
 * Sade Elo çizgisi (Revolut tarzı): ızgara yok, yalnızca başlangıç çizgisi, çizgi altında
 * hafif dolgu ve son değerde top sarısı nokta. En düşük ve en yüksek değer sağda yazılı.
 */
function EloChart({ values, height = 120, accessibilityLabel, className }: EloChartProps) {
  const colors = useThemeColors();
  const [width, setWidth] = React.useState(0);
  const onLayout = (event: LayoutChangeEvent) => setWidth(event.nativeEvent.layout.width);

  const min = Math.min(...values);
  const max = Math.max(...values);
  // Düz çizgi ortada dursun: aralık sıfırsa ±10 Elo.
  const low = max === min ? min - 10 : min;
  const high = max === min ? max + 10 : max;
  const plotWidth = Math.max(width - PAD_X * 2, 0);

  const points = values.map((value, index) => ({
    x: PAD_X + (values.length === 1 ? plotWidth : (index / (values.length - 1)) * plotWidth),
    y: PAD_Y + (1 - (value - low) / (high - low)) * (height - PAD_Y * 2),
  }));
  const line = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`);
  const first = points[0];
  const last = points[points.length - 1];
  const area =
    first && last ? `${line.join(' ')} L${last.x},${height} L${first.x},${height} Z` : '';

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      className={cn('flex-row gap-3', className)}
    >
      <View className="flex-1" style={{ height }} onLayout={onLayout}>
        {width > 0 && first && last ? (
          <Svg width={width} height={height}>
            <Defs>
              <LinearGradient id="elo-fill" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={colors.primary} stopOpacity={0.18} />
                <Stop offset="1" stopColor={colors.primary} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            {/* Başlangıç Elo'su: ilerlemenin referans çizgisi. */}
            <Line
              x1={0}
              x2={width}
              y1={first.y}
              y2={first.y}
              stroke={colors.line}
              strokeWidth={1}
              strokeDasharray="3 4"
            />
            <Path d={area} fill="url(#elo-fill)" />
            <Path
              d={line.join(' ')}
              fill="none"
              stroke={colors.primary}
              strokeWidth={2}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            <Circle
              cx={last.x}
              cy={last.y}
              r={DOT + 1}
              fill={colors.accent}
              stroke={colors.primary}
              strokeWidth={2}
            />
          </Svg>
        ) : null}
      </View>
      <View className="justify-between py-1" style={{ height }}>
        <Text variant="caption" style={{ fontVariant: ['tabular-nums'] }}>
          {max}
        </Text>
        <Text variant="caption" style={{ fontVariant: ['tabular-nums'] }}>
          {min}
        </Text>
      </View>
    </View>
  );
}

export { EloChart };
export type { EloChartProps };
