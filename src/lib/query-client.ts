import { focusManager, MutationCache, QueryClient } from '@tanstack/react-query';
import { AppState, Platform } from 'react-native';

export const queryClient: QueryClient = new QueryClient({
  // Uygulama açıkken askıya alınan kişinin yazması reddedilir; profil yeniden okununca askı
  // ekranına geçer. Hata türleri ekranlarda sarmalandığı için her yazma hatasında bakılır.
  mutationCache: new MutationCache({
    onError: (_error, _variables, _context, mutation) => {
      if (mutation.meta?.keepProfileOnError) return;
      void queryClient.invalidateQueries({ queryKey: ['profile'], exact: false });
    },
  }),
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 2 },
  },
});

/** Uygulama öne gelince bayatlayan sorgular yenilensin (webde bunu tarayıcı zaten yapar). */
export function subscribeToAppFocus() {
  if (Platform.OS === 'web') return () => {};
  const subscription = AppState.addEventListener('change', (status) => {
    focusManager.setFocused(status === 'active');
  });
  return () => subscription.remove();
}
