import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

const run = (effect: () => Promise<void>) => {
  if (Platform.OS === 'web') return;
  // Haptik desteklenmeyen cihazlarda sessizce geçilir; kullanıcı akışını etkilemez.
  effect().catch(() => {});
};

export const haptics = {
  tap: () => run(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)),
  selection: () => run(() => Haptics.selectionAsync()),
  success: () => run(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
};
