import { useQueryClient } from '@tanstack/react-query';
import * as React from 'react';

import { subscribeToAuth, type AuthUser } from '@/api/auth';

type SessionState = { status: 'loading' } | { status: 'ready'; user: AuthUser | null };

const SessionContext = React.createContext<SessionState>({ status: 'loading' });

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [state, setState] = React.useState<SessionState>({ status: 'loading' });
  const previousId = React.useRef<string | null>(null);

  React.useEffect(
    () =>
      subscribeToAuth((user) => {
        // Çıkışta ya da hesap değişiminde önceki kullanıcının verisi bellekte kalmaz.
        if (previousId.current && previousId.current !== user?.id) queryClient.clear();
        previousId.current = user?.id ?? null;
        setState({ status: 'ready', user });
      }),
    [queryClient],
  );

  return <SessionContext.Provider value={state}>{children}</SessionContext.Provider>;
}

export function useSession() {
  return React.useContext(SessionContext);
}

/** Yalnızca oturum açıkken görünen ekranlarda kullanılır. */
export function useUser(): AuthUser | null {
  const session = React.useContext(SessionContext);
  return session.status === 'ready' ? session.user : null;
}
