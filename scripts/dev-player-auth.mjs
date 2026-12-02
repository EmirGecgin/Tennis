// dev-player için yerel giriş: anahtarlar `supabase status`'tan, kod yerel Mailpit'ten okunur.
import { execFileSync } from 'node:child_process';

import { createClient } from '@supabase/supabase-js';

const status = JSON.parse(
  execFileSync('npx', ['supabase', 'status', '-o', 'json'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }),
);
if (!/^http:\/\/(127\.0\.0\.1|localhost):/.test(status.API_URL)) {
  throw new Error('dev-player yalnızca yerel Supabase ile çalışır.');
}

export const newClient = () =>
  createClient(status.API_URL, status.PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

/** Var olan bir hesapla kodla giriş yapar; kullanıcı kimliğini döner. */
export async function signInAs(client, email) {
  const sent = await client.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
  if (sent.error) throw sent.error;
  for (let attempt = 0; attempt < 40; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 250));
    const search = await fetch(
      `${status.MAILPIT_URL}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`,
    ).then((r) => r.json());
    const id = search.messages?.[0]?.ID;
    if (!id) continue;
    const message = await fetch(`${status.MAILPIT_URL}/api/v1/message/${id}`).then((r) => r.json());
    const token = message.Text.match(/\b\d{6}\b/)?.[0];
    if (!token) continue;
    const verified = await client.auth.verifyOtp({ email, token, type: 'email' });
    if (verified.error) throw verified.error;
    return verified.data.user.id;
  }
  throw new Error(`Giriş kodu gelmedi: ${email}`);
}
