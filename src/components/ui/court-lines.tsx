import { View } from 'react-native';
import Svg, { G, Line, Rect } from 'react-native-svg';

import { cn } from '@/lib/utils';
import { useThemeColors } from '@/theme';

/** Gerçek kort ölçüleri (metre). Çizim bu orana sadıktır. */
const COURT = {
  length: 23.77,
  width: 10.97,
  singlesInset: 1.37,
  serviceFromNet: 6.4,
  centerMark: 0.3,
};

type CourtLinesProps = {
  /** Çizgi rengi; verilmezse tema metin rengi. */
  color?: string;
  opacity?: number;
  /** Ekran noktası cinsinden çizgi kalınlığı. */
  strokeWidth?: number;
  /** `slice` kapsayıcıyı taşarak doldurur, `meet` kortun tamamını sığdırır. */
  fit?: 'slice' | 'meet';
  className?: string;
};

/** Uygulamanın imzası: soluk kort çizimi. Yalnızca süs, ekran okuyuculardan gizli. */
function CourtLines({
  color,
  opacity = 0.14,
  strokeWidth = 1,
  fit = 'slice',
  className,
}: CourtLinesProps) {
  const colors = useThemeColors();
  const stroke = color ?? colors.text;

  const { length, width, singlesInset, serviceFromNet, centerMark } = COURT;
  const net = length / 2;
  const middle = width / 2;
  const lineProps = { stroke, strokeWidth, vectorEffect: 'non-scaling-stroke' as const };
  const pad = 0.15;

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className={cn('absolute bottom-0 left-0 right-0 top-0', className)}
    >
      <Svg
        width="100%"
        height="100%"
        viewBox={`${-pad} ${-pad} ${length + pad * 2} ${width + pad * 2}`}
        preserveAspectRatio={`xMidYMid ${fit}`}
      >
        <G opacity={opacity}>
          <Rect x={0} y={0} width={length} height={width} fill="none" {...lineProps} />
          <Line x1={0} y1={singlesInset} x2={length} y2={singlesInset} {...lineProps} />
          <Line
            x1={0}
            y1={width - singlesInset}
            x2={length}
            y2={width - singlesInset}
            {...lineProps}
          />
          <Line x1={net} y1={0} x2={net} y2={width} {...lineProps} />
          {[net - serviceFromNet, net + serviceFromNet].map((x) => (
            <Line
              key={x}
              x1={x}
              y1={singlesInset}
              x2={x}
              y2={width - singlesInset}
              {...lineProps}
            />
          ))}
          <Line
            x1={net - serviceFromNet}
            y1={middle}
            x2={net + serviceFromNet}
            y2={middle}
            {...lineProps}
          />
          <Line x1={0} y1={middle} x2={centerMark} y2={middle} {...lineProps} />
          <Line x1={length - centerMark} y1={middle} x2={length} y2={middle} {...lineProps} />
        </G>
      </Svg>
    </View>
  );
}

export { CourtLines };
