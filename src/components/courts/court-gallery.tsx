import { Image } from 'expo-image';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, useWindowDimensions, View } from 'react-native';

import { getCourtPhotoUrl } from '@/api/courts';
import { CourtLines, surfaceColorClass, Text } from '@/components/ui';
import { cn } from '@/lib/utils';
import { useThemeColors } from '@/theme';
import type { CourtSummary, CourtSurface } from '@/types/domain';

const HEIGHT = 260;

type CourtGalleryProps = {
  court: Pick<CourtSummary, 'name' | 'photos'>;
  surface: CourtSurface;
};

/**
 * Kenardan kenara fotoğraf galerisi; sayfa sayfa kayar. Fotoğraf yoksa zemin renginde kort
 * çizimi gösterilir (stok görsel kullanılmaz).
 */
export function CourtGallery({ court, surface }: CourtGalleryProps) {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const { width } = useWindowDimensions();
  const [page, setPage] = React.useState(0);
  const total = court.photos.length;

  if (total === 0) {
    return (
      <View className={cn('w-full', surfaceColorClass[surface])} style={{ height: HEIGHT }}>
        <CourtLines color={colors.onCourt} opacity={0.6} strokeWidth={1.5} fit="meet" />
      </View>
    );
  }

  return (
    <View style={{ height: HEIGHT }}>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(event) =>
          setPage(Math.round(event.nativeEvent.contentOffset.x / Math.max(width, 1)))
        }
      >
        {court.photos.map((path, index) => (
          <Image
            key={path}
            source={{ uri: getCourtPhotoUrl(path) }}
            style={{ width, height: HEIGHT }}
            contentFit="cover"
            transition={150}
            accessibilityLabel={t('courtDetail.photoA11y', {
              name: court.name,
              index: index + 1,
              total,
            })}
          />
        ))}
      </ScrollView>
      {total > 1 ? (
        <View className="absolute bottom-3 right-4 rounded-full bg-court/80 px-3 py-1">
          <Text variant="label" className="text-on-court">
            {t('courtDetail.photoCounter', { index: page + 1, total })}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
