import { Image } from 'expo-image';
import { ImagePlus, X } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';

import { Badge } from '@/components/ui/badge';
import { Icon } from '@/components/ui/icon';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Text } from '@/components/ui/text';
import { haptics } from '@/lib/haptics';

type PhotoGridProps = {
  photos: readonly { key: string; uri: string }[];
  max: number;
  onAdd: () => void;
  onRemove: (index: number) => void;
  /** Fotoğrafı başa alır; ilk fotoğraf kapaktır. */
  onMakeCover: (index: number) => void;
};

/** Üç sütunlu galeri ızgarası: ilki kapak, dokunulan fotoğraf kapak olur. */
function PhotoGrid({ photos, max, onAdd, onRemove, onMakeCover }: PhotoGridProps) {
  const { t } = useTranslation();

  return (
    <View className="-m-1 flex-row flex-wrap">
      {photos.map((photo, index) => (
        <View key={photo.key} className="aspect-square w-1/3 p-1">
          <Pressable
            accessibilityRole={index === 0 ? 'image' : 'button'}
            accessibilityLabel={t('photoGrid.photoA11y', { index: index + 1 })}
            accessibilityHint={index === 0 ? t('photoGrid.cover') : t('photoGrid.makeCoverHint')}
            disabled={index === 0}
            onPress={() => {
              haptics.selection();
              onMakeCover(index);
            }}
            className="flex-1 overflow-hidden rounded-card bg-surface-muted active:opacity-70"
          >
            <Image
              source={{ uri: photo.uri }}
              contentFit="cover"
              transition={120}
              accessibilityIgnoresInvertColors
              style={{ flex: 1 }}
            />
            {index === 0 ? (
              <Badge
                tone="accent"
                label={t('photoGrid.cover')}
                className="absolute bottom-2 left-2"
              />
            ) : null}
          </Pressable>
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={t('photoGrid.removeA11y', { index: index + 1 })}
            onPress={() => onRemove(index)}
            hitSlop={8}
            containerClassName="absolute right-2 top-2"
            className="h-7 w-7 items-center justify-center rounded-full bg-court/80"
          >
            <Icon as={X} size={16} className="text-on-court" />
          </PressableScale>
        </View>
      ))}
      {photos.length < max ? (
        <View className="aspect-square w-1/3 p-1">
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={t('photoGrid.add')}
            onPress={onAdd}
            className="aspect-square items-center justify-center gap-1 rounded-card border border-dashed border-line"
          >
            <Icon as={ImagePlus} size={22} className="text-text-muted" />
            <Text variant="caption">{t('photoGrid.count', { count: photos.length, max })}</Text>
          </PressableScale>
        </View>
      ) : null}
    </View>
  );
}

export { PhotoGrid };
export type { PhotoGridProps };
