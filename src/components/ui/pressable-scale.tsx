import * as React from 'react';
import { Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { haptics } from '@/lib/haptics';

type PressableScaleProps = React.ComponentProps<typeof Pressable> & {
  /** Yerleşim sınıfları (flex, self-*, margin) dış kapsayıcıya verilir. */
  containerClassName?: string;
  haptic?: keyof typeof haptics | 'none';
};

const PRESSED_SCALE = 0.97;
const DURATION_MS = 110;

/** Basınca hafifçe küçülen ve haptik veren dokunma alanı (ROADMAP 5.7). */
function PressableScale({
  containerClassName,
  haptic = 'tap',
  onPress,
  onPressIn,
  onPressOut,
  ...props
}: PressableScaleProps) {
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  // NativeWind sınıfları Reanimated görünümüne uygulanmadığı için yerleşim düz View'da.
  return (
    <View className={containerClassName}>
      <Animated.View style={animatedStyle}>
        <Pressable
          onPressIn={(event) => {
            scale.set(withTiming(PRESSED_SCALE, { duration: DURATION_MS }));
            onPressIn?.(event);
          }}
          onPressOut={(event) => {
            scale.set(withTiming(1, { duration: DURATION_MS }));
            onPressOut?.(event);
          }}
          onPress={
            onPress
              ? (event) => {
                  if (haptic !== 'none') haptics[haptic]();
                  onPress(event);
                }
              : undefined
          }
          {...props}
        />
      </Animated.View>
    </View>
  );
}

export { PressableScale };
export type { PressableScaleProps };
