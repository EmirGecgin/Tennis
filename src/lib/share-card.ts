import * as Sharing from 'expo-sharing';
import type { ComponentRef, RefObject } from 'react';
import { PixelRatio, type View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { SCORE_CARD_EXPORT } from '@/components/matches/score-card';

export class ShareUnavailableError extends Error {
  constructor() {
    super('Sharing is not available on this device');
    this.name = 'ShareUnavailableError';
  }
}

/**
 * Kartı 1080×1920 PNG olarak çeker ve sistem paylaşım sayfasını açar (Instagram oradan
 * seçilir; doğrudan Stories paylaşımı bu fazda yok, karar 8). Dosya önbellekte kalır,
 * sunucuya yüklenmez.
 */
export async function shareScoreCard(
  ref: RefObject<ComponentRef<typeof View> | null>,
  dialogTitle: string,
) {
  if (!(await Sharing.isAvailableAsync())) throw new ShareUnavailableError();
  const uri = await captureRef(ref, {
    format: 'png',
    quality: 1,
    result: 'tmpfile',
    // view-shot boyutu nokta olarak alır ve ekranın piksel oranıyla çarpar (3x'te 3240 px
    // çıkıyordu); piksel karşılığı tam 1080×1920 olsun diye orana bölünür.
    width: SCORE_CARD_EXPORT.width / PixelRatio.get(),
    height: SCORE_CARD_EXPORT.height / PixelRatio.get(),
  });
  await Sharing.shareAsync(uri, { mimeType: 'image/png', UTI: 'public.png', dialogTitle });
}
