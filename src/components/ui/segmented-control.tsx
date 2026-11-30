import * as React from 'react';
import { Pressable, View, type LayoutChangeEvent } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { Text } from '@/components/ui/text';
import { haptics } from '@/lib/haptics';
import { cn } from '@/lib/utils';

type Segment<T extends string> = { value: T; label: string };

type SegmentedControlProps<T extends string> = {
  segments: readonly Segment<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
};

const TRACK_PADDING = 4;

function SegmentedControl<T extends string>({
  segments,
  value,
  onChange,
  className,
}: SegmentedControlProps<T>) {
  const [trackWidth, setTrackWidth] = React.useState(0);
  const segmentWidth =
    trackWidth > 0 ? (trackWidth - TRACK_PADDING * 2) / Math.max(segments.length, 1) : 0;
  const selectedIndex = Math.max(
    segments.findIndex((segment) => segment.value === value),
    0,
  );
  const offset = useSharedValue(0);

  React.useEffect(() => {
    offset.set(withTiming(selectedIndex * segmentWidth, { duration: 180 }));
  }, [offset, selectedIndex, segmentWidth]);

  const indicatorStyle = useAnimatedStyle(() => ({ transform: [{ translateX: offset.value }] }));

  return (
    <View
      accessibilityRole="tablist"
      onLayout={(event: LayoutChangeEvent) => setTrackWidth(event.nativeEvent.layout.width)}
      className={cn('flex-row rounded-button bg-surface-muted p-1', className)}
    >
      {segmentWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            {
              position: 'absolute',
              top: TRACK_PADDING,
              bottom: TRACK_PADDING,
              left: TRACK_PADDING,
            },
            { width: segmentWidth },
            indicatorStyle,
          ]}
        >
          <View className="flex-1 rounded-[10px] bg-surface" />
        </Animated.View>
      ) : null}
      {segments.map((segment) => {
        const selected = segment.value === value;
        return (
          <Pressable
            key={segment.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => {
              if (selected) return;
              haptics.selection();
              onChange(segment.value);
            }}
            className="h-11 flex-1 items-center justify-center px-2"
          >
            <Text
              variant={selected ? 'bodyStrong' : 'bodyMedium'}
              className={selected ? 'text-text' : 'text-text-muted'}
              numberOfLines={1}
            >
              {segment.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export { SegmentedControl };
export type { Segment, SegmentedControlProps };
