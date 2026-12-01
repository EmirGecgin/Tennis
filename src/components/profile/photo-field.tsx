import * as ImagePicker from 'expo-image-picker';
import { ImagePlus, Trash2 } from 'lucide-react-native';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Avatar, Button, Text } from '@/components/ui';
import type { PickedImage } from '@/lib/image';

type PhotoFieldProps = {
  /** Baş harfler için. */
  name: string;
  uri: string | null;
  onPick: (image: PickedImage) => void;
  onRemove: () => void;
};

/** Profil fotoğrafı önizlemesi ve galeriden seçim. */
export function PhotoField({ name, uri, onPick, onRemove }: PhotoFieldProps) {
  const { t } = useTranslation();
  const [failed, setFailed] = React.useState(false);

  const pick = async () => {
    setFailed(false);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 1,
      });
      const asset = result.canceled ? undefined : result.assets[0];
      if (asset) onPick({ uri: asset.uri, width: asset.width, height: asset.height });
    } catch {
      // Bazı dosya türleri (ör. bozuk ya da buluttan inmeyen) açılamayabilir.
      setFailed(true);
    }
  };

  return (
    <View className="gap-4">
      <Avatar name={name || t('profileForm.photoA11y')} uri={uri} size="xl" />
      <View className="flex-row flex-wrap gap-2">
        <Button
          variant="secondary"
          icon={ImagePlus}
          label={uri ? t('profileForm.photoChange') : t('profileForm.photoChoose')}
          onPress={pick}
        />
        {uri ? (
          <Button
            variant="ghost"
            icon={Trash2}
            label={t('profileForm.photoRemove')}
            onPress={onRemove}
          />
        ) : null}
      </View>
      {failed ? (
        <Text variant="caption" accessibilityLiveRegion="polite" className="text-danger">
          {t('profileForm.photoError')}
        </Text>
      ) : null}
    </View>
  );
}
