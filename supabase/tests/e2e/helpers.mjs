// Uçtan uca testlerin ortak parçaları: yerel yığın anahtarları, kodla giriş, adım çıktısı.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

import { createClient } from '@supabase/supabase-js';

// Anahtarlar çalışan yerel yığından okunur; repoda anahtar tutulmaz.
const status = JSON.parse(
  execFileSync('npx', ['supabase', 'status', '-o', 'json'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }),
);
export const { API_URL, PUBLISHABLE_KEY, MAILPIT_URL, SECRET_KEY } = status;
assert.match(API_URL, /^http:\/\/(127\.0\.0\.1|localhost):/, 'yalnızca yerel yığında çalışır');

export const newClient = () =>
  createClient(API_URL, PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

/** Yalnızca yerelde: testin bıraktığı satırları silmek ve maç saatini geçmişe almak için. */
export const adminClient = () =>
  createClient(API_URL, SECRET_KEY, { auth: { persistSession: false, autoRefreshToken: false } });

async function latestCode(email) {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    const search = await fetch(
      `${MAILPIT_URL}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`,
    ).then((r) => r.json());
    const id = search.messages?.[0]?.ID;
    if (id) {
      const message = await fetch(`${MAILPIT_URL}/api/v1/message/${id}`).then((r) => r.json());
      const code = message.Text.match(/\b\d{6}\b/)?.[0];
      assert.ok(code, 'e-postada 6 haneli kod olmalı');
      return code;
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`E-posta gelmedi: ${email}`);
}

export async function signIn(label) {
  const client = newClient();
  const email = `${label}-${Date.now()}@test.local`;
  const sent = await client.auth.signInWithOtp({ email });
  assert.equal(sent.error, null);
  const verified = await client.auth.verifyOtp({
    email,
    token: await latestCode(email),
    type: 'email',
  });
  assert.equal(verified.error, null);
  return { client, id: verified.data.user.id };
}

export const step = (name) => console.log(`✓ ${name}`);

/** En küçük geçerli JPEG başlangıcı; depo yalnızca içerik türünü ve boyutu denetler. */
export const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);

export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
