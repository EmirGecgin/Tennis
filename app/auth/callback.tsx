import { Redirect } from 'expo-router';

/**
 * Tarayıcıdan dönen adres (`tennisapp://auth/callback`) yönlendiriciye de ulaşabilir (Android).
 * Kodu `signInWithGoogle` işler; bu ekran yalnızca "sayfa bulunamadı" görünmesini engeller.
 */
export default function AuthCallbackScreen() {
  return <Redirect href="/" />;
}
