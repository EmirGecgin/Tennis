import * as React from 'react';

/** Saniyelik geri sayım. Bitiş anı saklanır; uygulama arka plandayken de doğru kalır. */
export function useCountdown(seconds: number) {
  const [deadline, setDeadline] = React.useState(() => Date.now() + seconds * 1000);
  const [now, setNow] = React.useState(() => Date.now());
  const remaining = Math.max(Math.ceil((deadline - now) / 1000), 0);

  React.useEffect(() => {
    if (remaining === 0) return;
    const timer = setTimeout(() => setNow(Date.now()), 500);
    return () => clearTimeout(timer);
  }, [now, remaining]);

  const restart = React.useCallback(() => {
    const current = Date.now();
    setNow(current);
    setDeadline(current + seconds * 1000);
  }, [seconds]);

  return { remaining, restart };
}
