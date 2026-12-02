import AsyncStorage from '@react-native-async-storage/async-storage';
import LottieView from 'lottie-react-native';
import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { Text } from '@/components/ui';
import { haptics } from '@/lib/haptics';

const winBurst = require('../../../assets/animations/win-burst.json');

/** Kutlama bir maç için bir kez gösterilir (cihazda saklanır). */
const storageKey = (matchId: string) => `celebrated:${matchId}`;
/** Animasyon bittikten sonra başlığın ekranda kaldığı süre. */
const HOLD_MS = 900;

type WinCelebrationProps = {
  matchId: string;
  /** Yalnızca kazanılan, onaylanmış tekler maçında `true` verilir. */
  active: boolean;
  /** "+18" gibi; Elo değişimi yüklenmediyse boş. */
  eloDelta?: string;
};

/**
 * Kazanınca kısa kutlama (ROADMAP 5.3, anlamlı hareket): top fırlar, çizgiler açılır,
 * "Set senin!" yazar; haptic ile. Dokununca ya da kendiliğinden kapanır. Kaybedene
 * gösterilmez (karar: nötr metin yeter).
 */
export function WinCelebration({ matchId, active, eloDelta }: WinCelebrationProps) {
  const { t } = useTranslation();
  const [visible, setVisible] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    if (!active) return;
    let cancelled = false;
    void (async () => {
      const seen = await AsyncStorage.getItem(storageKey(matchId)).catch(() => null);
      if (cancelled || seen) return;
      await AsyncStorage.setItem(storageKey(matchId), '1').catch(() => undefined);
      haptics.success();
      setVisible(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [active, matchId]);

  React.useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  if (!visible) return null;

  const close = () => setVisible(false);

  return (
    <Animated.View
      entering={FadeIn.duration(180)}
      exiting={FadeOut.duration(220)}
      className="absolute inset-0 z-10"
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('celebration.dismiss')}
        onPress={close}
        className="flex-1 items-center justify-center bg-court/90"
      >
        <View className="items-center gap-2" accessibilityLiveRegion="assertive">
          <LottieView
            source={winBurst}
            autoPlay
            loop={false}
            style={{ width: 220, height: 220 }}
            onAnimationFinish={() => {
              timer.current = setTimeout(close, HOLD_MS);
            }}
          />
          <Text variant="hero" className="text-on-court">
            {t('celebration.title')}
          </Text>
          {eloDelta ? (
            <Text variant="numeric" className="text-on-court">
              {t('celebration.subtitle', { delta: eloDelta })}
            </Text>
          ) : null}
        </View>
      </Pressable>
    </Animated.View>
  );
}
