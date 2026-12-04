import AsyncStorage from '@react-native-async-storage/async-storage';

import { getSupabase } from '@/lib/supabase';

/** Bu telefonda en son kaydedilen push adresi; çıkışta sunucudan silmek için tutulur. */
const STORED_TOKEN_KEY = 'push-token';

/** Telefonun Expo push adresini oturumdaki kullanıcıya bağlar. */
export async function registerPushToken(token: string, platform: 'ios' | 'android') {
  const { error } = await getSupabase().rpc('register_push_token', { token, platform });
  if (error) throw error;
  await AsyncStorage.setItem(STORED_TOKEN_KEY, token).catch(() => undefined);
}

/** Çıkışta: bu telefona artık bu hesabın bildirimi gitmesin. Hata çıkışı engellemez. */
export async function forgetPushToken() {
  const token = await AsyncStorage.getItem(STORED_TOKEN_KEY).catch(() => null);
  if (!token) return;
  await getSupabase()
    .rpc('unregister_push_token', { token })
    .then(
      () => undefined,
      () => undefined,
    );
  await AsyncStorage.removeItem(STORED_TOKEN_KEY).catch(() => undefined);
}
