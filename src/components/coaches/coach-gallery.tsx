import { Image } from 'expo-image';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, useWindowDimensions, View } from 'react-native';

import { getGalleryUrl } from '@/api/coaches';
import { CourtLines, Text } from '@/components/ui';
import { useThemeColors } from '@/theme';

const HEIGHT = 300;

/**
 * Kenardan kenara galeri, sayfa sayfa kayar. Fotoğraf yoksa profil fotoğrafı, o da yoksa
 * kort zemininde kort çizimi (stok görsel kullanılmaz).
 */
export function CoachGallery({
  name,
  gallery,
  fallbackUrl,
}: {
  name: string;
  gallery: readonly string[];
  fallbackUrl: string | null;
}) {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const { width } = useWindowDimensions();
  const [page, setPage] = React.useState(0);
  const urls = gallery.length > 0 ? gallery.map(getGalleryUrl) : fallbackUrl ? [fallbackUrl] : [];
  const total = urls.length;

  if (total === 0) {
    return (
      <View className="w-full bg-court" style={{ height: HEIGHT }}>
        <CourtLines color={colors.onCourt} opacity={0.4} strokeWidth={1.5} fit="meet" />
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
        {urls.map((url, index) => (
          <Image
            key={url}
            source={{ uri: url }}
            style={{ width, height: HEIGHT }}
            contentFit="cover"
            transition={150}
            accessibilityLabel={t('coachDetail.photoA11y', { name, index: index + 1, total })}
          />
        ))}
      </ScrollView>
      {total > 1 ? (
        <View className="absolute bottom-3 right-4 rounded-full bg-court/80 px-3 py-1">
          <Text variant="label" className="text-on-court">
            {t('coachDetail.photoCounter', { index: page + 1, total })}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
