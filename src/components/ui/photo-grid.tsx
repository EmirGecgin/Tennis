import { Image } from 'expo-image';
import { ImagePlus, X } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { Badge } from '@/components/ui/badge';
import { Icon } from '@/components/ui/icon';
import { PressableScale } from '@/components/ui/pressable-scale';
import { Text } from '@/components/ui/text';
import { haptics } from '@/lib/haptics';
import { useThemeColors } from '@/theme';

type PhotoGridProps = {
  /** `uri` boşsa (adres alınamadı) yalnızca zemin görünür. */
  photos: readonly { key: string; uri: string | null }[];
  max: number;
  onAdd: () => void;
  onRemove: (index: number) => void;
  /** Verilirse ilk fotoğraf kapaktır; dokunulan fotoğraf başa alınır. */
  onMakeCover?: (index: number) => void;
  /** Ekleme ve silme kapalı (ör. incelenen belgeler). */
  readOnly?: boolean;
  /** Ekleme sürerken ekleme kutusu kapalı. */
  adding?: boolean;
  /** Fotoğrafın erişilebilirlik adı; `index` 1'den başlar. */
  itemLabel?: (index: number) => string;
};

/** Üç sütunlu galeri ızgarası: ilki kapak, dokunulan fotoğraf kapak olur. */
function PhotoGrid({
  photos,
  max,
  onAdd,
  onRemove,
  onMakeCover,
  readOnly = false,
  adding = false,
  itemLabel,
}: PhotoGridProps) {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const label = (index: number) => itemLabel?.(index) ?? t('photoGrid.photoA11y', { index });

  return (
    <View className="-m-1 flex-row flex-wrap">
      {photos.map((photo, index) => {
        const cover = Boolean(onMakeCover) && index === 0;
        const image = (
          <>
            {photo.uri ? (
              <Image
                source={{ uri: photo.uri }}
                contentFit="cover"
                transition={120}
                accessibilityIgnoresInvertColors
                style={{ flex: 1 }}
              />
            ) : null}
            {cover ? (
              <Badge
                tone="accent"
                label={t('photoGrid.cover')}
                className="absolute bottom-2 left-2"
              />
            ) : null}
          </>
        );
        return (
          <View key={photo.key} className="aspect-square w-1/3 p-1">
            {onMakeCover && index > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={label(index + 1)}
                accessibilityHint={t('photoGrid.makeCoverHint')}
                onPress={() => {
                  haptics.selection();
                  onMakeCover(index);
                }}
                className="flex-1 overflow-hidden rounded-card bg-surface-muted active:opacity-70"
              >
                {image}
              </Pressable>
            ) : (
              <View
                accessible
                accessibilityRole="image"
                accessibilityLabel={
                  cover ? `${label(index + 1)}, ${t('photoGrid.cover')}` : label(index + 1)
                }
                className="flex-1 overflow-hidden rounded-card bg-surface-muted"
              >
                {image}
              </View>
            )}
            {readOnly ? null : (
              <PressableScale
                accessibilityRole="button"
                accessibilityLabel={t('photoGrid.removeA11y', { name: label(index + 1) })}
                onPress={() => onRemove(index)}
                hitSlop={8}
                containerClassName="absolute right-2 top-2"
                className="h-7 w-7 items-center justify-center rounded-full bg-court/80"
              >
                <Icon as={X} size={16} className="text-on-court" />
              </PressableScale>
            )}
          </View>
        );
      })}
      {!readOnly && photos.length < max ? (
        <View className="aspect-square w-1/3 p-1">
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={t('photoGrid.add')}
            accessibilityState={{ busy: adding, disabled: adding }}
            disabled={adding}
            onPress={onAdd}
            className="aspect-square items-center justify-center gap-1 rounded-card border border-dashed border-line"
          >
            {adding ? (
              <ActivityIndicator color={colors.textMuted} />
            ) : (
              <>
                <Icon as={ImagePlus} size={22} className="text-text-muted" />
                <Text variant="caption">{t('photoGrid.count', { count: photos.length, max })}</Text>
              </>
            )}
          </PressableScale>
        </View>
      ) : null}
    </View>
  );
}

export { PhotoGrid };
export type { PhotoGridProps };
