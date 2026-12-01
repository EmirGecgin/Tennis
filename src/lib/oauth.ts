/** Tarayıcıdan uygulamaya dönen adresten giriş kodunu ya da hatayı okur. */
export type AuthCallback =
  { kind: 'code'; code: string } | { kind: 'error'; message: string } | { kind: 'none' };

export function parseAuthCallback(url: string): AuthCallback {
  const queryStart = url.indexOf('?');
  const hashStart = url.indexOf('#');
  // Supabase sonucu sorguda (`?code=`) ya da parçada (`#error=`) döndürebilir.
  const parts = [
    queryStart === -1
      ? ''
      : url.slice(queryStart + 1, hashStart > queryStart ? hashStart : undefined),
    hashStart === -1 ? '' : url.slice(hashStart + 1),
  ];
  for (const part of parts) {
    const params = new URLSearchParams(part);
    const error = params.get('error_description') ?? params.get('error');
    if (error) return { kind: 'error', message: error };
    const code = params.get('code');
    if (code) return { kind: 'code', code };
  }
  return { kind: 'none' };
}
