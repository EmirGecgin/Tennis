import * as Crypto from 'expo-crypto';
import * as ImagePicker from 'expo-image-picker';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { getGalleryUrl } from '@/api/coaches';
import { PhotoGrid, Text } from '@/components/ui';
import type { GalleryItem } from '@/hooks/use-coaches';
import { GALLERY_MAX } from '@/lib/validation/coach';

type GalleryFieldProps = {
  value: GalleryItem[];
  onChange: (items: GalleryItem[]) => void;
};

/** Hoca galerisi: en fazla 6 fotoğraf; yeni seçilenler kayıtta yüklenir. */
export function GalleryField({ value, onChange }: GalleryFieldProps) {
  const { t } = useTranslation();
  const [failed, setFailed] = React.useState(false);

  const add = async () => {
    setFailed(false);
    const remaining = GALLERY_MAX - value.length;
    if (remaining <= 0) return;
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: remaining,
        quality: 1,
      });
      if (result.canceled) return;
      const picked: GalleryItem[] = result.assets.slice(0, remaining).map((asset) => ({
        kind: 'new',
        key: Crypto.randomUUID(),
        image: { uri: asset.uri, width: asset.width, height: asset.height },
      }));
      onChange([...value, ...picked]);
    } catch {
      setFailed(true);
    }
  };

  const photos = value.map((item) => ({
    key: item.key,
    uri: item.kind === 'stored' ? getGalleryUrl(item.path) : item.image.uri,
  }));

  return (
    <View className="gap-2">
      <PhotoGrid
        photos={photos}
        max={GALLERY_MAX}
        onAdd={add}
        onRemove={(index) => onChange(value.filter((_, i) => i !== index))}
        onMakeCover={(index) => {
          const item = value[index];
          if (item) onChange([item, ...value.filter((_, i) => i !== index)]);
        }}
      />
      {failed ? (
        <Text variant="caption" accessibilityLiveRegion="polite" className="text-danger">
          {t('profileForm.photoError')}
        </Text>
      ) : (
        <Text variant="caption">{t('coachForm.galleryHint')}</Text>
      )}
    </View>
  );
}
