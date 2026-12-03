// Yerel Supabase'e karşı uçtan uca bildirim akışı (Faz 6A): `npm run test:e2e`.
// Teklif ve mesaj → tetikleyici bildirim yazar → pg_net `send-push`'u dürter → fonksiyon
// sahte Expo sunucusuna (bu dosya dinler) gönderir; geçersiz telefon adresi silinir.
// Gereken: `supabase/functions/.env` (`.env.example`'dan) ve seed'deki vault kayıtları.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';

import { adminClient, API_URL, signIn, step, wait } from './helpers.mjs';

const received = [];
const server = createServer((req, res) => {
  let body = '';
  req.on('data', (chunk) => (body += chunk));
  req.on('end', () => {
    const messages = JSON.parse(body);
    received.push(...messages);
    const data = messages.map((message) =>
      message.to.includes('eski')
        ? { status: 'error', message: 'not registered', details: { error: 'DeviceNotRegistered' } }
        : { status: 'ok', id: `bilet-${received.length}` },
    );
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ data }));
  });
});
await new Promise((resolve) => server.listen(54398, '127.0.0.1', resolve));

async function waitFor(check, label) {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const value = await check();
    if (value) return value;
    await wait(250);
  }
  throw new Error(`Beklenen olmadı: ${label}`);
}

const sender = await signIn('nf-a');
const receiver = await signIn('nf-b');
const admin = adminClient();
const liveToken = `ExponentPushToken[nf-${Date.now()}]`;
const deadToken = `ExponentPushToken[nf-eski-${Date.now()}]`;

try {
  for (const [user, name] of [
    [sender, 'Gönderen Test'],
    [receiver, 'Alıcı Test'],
  ]) {
    const { error } = await user.client.from('profiles').insert({
      id: user.id,
      full_name: name,
      city: 'İstanbul',
      district: 'Kadıköy',
      self_level: 'intermediate',
      plays_singles: true,
      role: 'player',
    });
    assert.equal(error, null, error?.message);
  }

  for (const [token, platform] of [
    [liveToken, 'ios'],
    [deadToken, 'android'],
  ]) {
    const { error } = await receiver.client.rpc('register_push_token', { token, platform });
    assert.equal(error, null, error?.message);
  }
  const hidden = await receiver.client.from('push_tokens').select('token');
  assert.ok(hidden.error, 'istemci push adreslerini okuyamamalı');
  step('alıcı iki telefon kaydetti; adresler istemciye kapalı');

  const request = await sender.client
    .from('match_requests')
    .insert({
      to_user: receiver.id,
      type: 'singles',
      proposed_times: [new Date(Date.now() + 2 * 86400000).toISOString()],
      city: 'İstanbul',
    })
    .select('id')
    .single();
  assert.equal(request.error, null, request.error?.message);

  const pushes = await waitFor(() => {
    const found = received.filter((m) => m.data?.payload?.request_id === request.data.id);
    return found.length === 2 ? found : null;
  }, 'teklif push’u');
  const live = pushes.find((m) => m.to === liveToken);
  assert.equal(live.title, 'Tekler maçı teklifi');
  assert.match(live.body, /^Gönderen Test sana teklif gönderdi\./);
  assert.equal(live.data.kind, 'request_received');
  assert.equal(live.badge, 1);
  step('teklif anında push oldu: doğru başlık, gövde, rozet sayısı');

  await waitFor(async () => {
    const { data } = await admin.from('push_tokens').select('token').eq('user_id', receiver.id);
    return data?.length === 1 && data[0].token === liveToken;
  }, 'geçersiz adresin silinmesi');
  const center = await receiver.client
    .from('notifications')
    .select('kind, push_status, payload, read_at');
  assert.equal(center.error, null, center.error?.message);
  assert.equal(center.data.length, 1);
  assert.equal(center.data[0].push_status, 'sent');
  assert.equal(center.data[0].payload.name, 'Gönderen Test');
  step('bildirim merkezde, "gitti" işaretli; Expo’nun reddettiği eski adres silindi');

  const read = await receiver.client
    .from('notifications')
    .update({ read_at: new Date().toISOString() })
    .is('read_at', null)
    .select('id');
  assert.equal(read.data?.length, 1);
  const tamper = await receiver.client
    .from('notifications')
    .update({ kind: 'message' })
    .select('id');
  assert.ok(tamper.error, 'bildirim türü değiştirilememeli');
  step('alıcı okundu işaretledi; içerik değiştirilemez');

  const unauthorized = await fetch(`${API_URL}/functions/v1/send-push`, {
    method: 'POST',
    headers: { 'x-push-secret': 'tahmin' },
  });
  assert.equal(unauthorized.status, 401);
  step('send-push sırsız çağrılamaz');
} finally {
  server.close();
  for (const user of [sender, receiver]) {
    await user.client.functions.invoke('delete-account', { method: 'POST' });
  }
  step('test kullanıcıları temizlendi');
}
process.exit(0);
