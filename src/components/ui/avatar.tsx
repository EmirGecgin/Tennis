import { Image } from 'expo-image';
import { View } from 'react-native';

import { Text } from '@/components/ui/text';
import { initials } from '@/lib/format';
import { cn } from '@/lib/utils';

const sizes = {
  sm: { box: 'h-9 w-9', text: 'text-[15px] leading-[18px]' },
  md: { box: 'h-12 w-12', text: 'text-[19px] leading-[22px]' },
  lg: { box: 'h-20 w-20', text: 'text-[30px] leading-[34px]' },
  xl: { box: 'h-36 w-36', text: 'text-[56px] leading-[60px]' },
} as const;

type AvatarProps = {
  name: string;
  uri?: string | null;
  size?: keyof typeof sizes;
  className?: string;
};

/** Fotoğraf yoksa (veya yüklenemezse) baş harfler görünür. */
function Avatar({ name, uri, size = 'md', className }: AvatarProps) {
  const { box, text } = sizes[size];

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={name}
      className={cn(
        'items-center justify-center overflow-hidden rounded-full bg-surface-muted',
        box,
        className,
      )}
    >
      <Text className={cn('font-display text-text', text)}>{initials(name)}</Text>
      {uri ? (
        <Image
          source={{ uri }}
          contentFit="cover"
          transition={150}
          style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
        />
      ) : null}
    </View>
  );
}

export { Avatar };
export type { AvatarProps };
