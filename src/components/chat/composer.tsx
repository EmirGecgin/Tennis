import * as ImagePicker from 'expo-image-picker';
import { ImagePlus, SendHorizontal } from 'lucide-react-native';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, TextInput, View } from 'react-native';

import { MESSAGE_MAX } from '@/api/chat';
import { Icon, PressableScale, Text } from '@/components/ui';
import type { PickedImage } from '@/lib/image';
import { cn } from '@/lib/utils';
import { useThemeColors } from '@/theme';

type ComposerProps = {
  sending: boolean;
  error?: string | null;
  onSend: (content: { body?: string; image?: PickedImage }) => Promise<unknown>;
};

/** Mesaj yazma alanı: fotoğraf ekle, yaz, gönder. Fotoğraf seçilince hemen gönderilir. */
export function Composer({ sending, error, onSend }: ComposerProps) {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const [body, setBody] = React.useState('');
  const [photoFailed, setPhotoFailed] = React.useState(false);
  const canSend = body.trim().length > 0 && !sending;

  const send = async () => {
    if (!canSend) return;
    const text = body;
    setBody('');
    // Gönderim başarısız olursa yazılan kaybolmasın.
    await onSend({ body: text }).catch(() => setBody(text));
  };

  const pick = async () => {
    setPhotoFailed(false);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 1,
      });
      const asset = result.canceled ? undefined : result.assets[0];
      if (asset)
        await onSend({ image: { uri: asset.uri, width: asset.width, height: asset.height } });
    } catch {
      setPhotoFailed(true);
    }
  };

  const message = error ?? (photoFailed ? t('chat.error.photo') : null);

  return (
    <View className="gap-2">
      {message ? (
        <Text variant="caption" accessibilityLiveRegion="polite" className="text-danger">
          {message}
        </Text>
      ) : null}
      <View className="flex-row items-end gap-2">
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={t('chat.attach')}
          onPress={() => void pick()}
          disabled={sending}
          className="h-11 w-11 items-center justify-center rounded-full bg-surface-muted"
        >
          <Icon as={ImagePlus} size={20} />
        </PressableScale>
        <TextInput
          value={body}
          onChangeText={setBody}
          placeholder={t('chat.placeholder')}
          placeholderTextColor={colors.textMuted}
          selectionColor={colors.primary}
          accessibilityLabel={t('chat.placeholder')}
          multiline
          maxLength={MESSAGE_MAX}
          className="max-h-32 min-h-11 flex-1 rounded-[22px] border border-line bg-surface px-4 py-3 font-body text-[16px] text-text"
        />
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={t('chat.send')}
          accessibilityState={{ disabled: !canSend, busy: sending }}
          onPress={() => void send()}
          disabled={!canSend}
          className={cn(
            'h-11 w-11 items-center justify-center rounded-full bg-primary',
            !canSend && !sending && 'opacity-40',
          )}
        >
          {sending ? (
            <ActivityIndicator color={colors.onPrimary} />
          ) : (
            <Icon as={SendHorizontal} size={20} className="text-on-primary" />
          )}
        </PressableScale>
      </View>
    </View>
  );
}
