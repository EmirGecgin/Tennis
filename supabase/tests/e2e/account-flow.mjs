// Yerel Supabase'e karşı uçtan uca hesap akışı: `npm run test:e2e` (önce `npm run db:start`).
// E-posta kodu → profil → fotoğraf → başka kullanıcıdan koruma → kort önerisi → hesap silme.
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
const { API_URL, PUBLISHABLE_KEY, MAILPIT_URL, SECRET_KEY } = status;
assert.match(API_URL, /^http:\/\/(127\.0\.0\.1|localhost):/, 'yalnızca yerel yığında çalışır');

const newClient = () =>
  createClient(API_URL, PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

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

async function signIn(label) {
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

const step = (name) => console.log(`✓ ${name}`);
// En küçük geçerli JPEG başlangıcı; depo yalnızca içerik türünü ve boyutu denetler.
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);

const a = await signIn('a');
const b = await signIn('b');
step('iki kullanıcı e-posta koduyla giriş yaptı');

const districts = await a.client.from('districts').select('city, name');
assert.equal(districts.error, null);
assert.equal(districts.data.length, 130);
for (const [user, name, city, district] of [
  [a, 'Elif Test', 'İstanbul', 'Kadıköy'],
  [b, 'Kerem Test', 'Ankara', 'Çankaya'],
]) {
  const { error } = await user.client.from('profiles').insert({
    id: user.id,
    full_name: name,
    city,
    district,
    self_level: 'intermediate',
    plays_singles: true,
  });
  assert.equal(error, null);
}
step('profiller oluşturuldu');

const path = `${a.id}/foto-${Date.now()}.jpg`;
const upload = await a.client.storage
  .from('avatars')
  .upload(path, JPEG, { contentType: 'image/jpeg' });
assert.equal(upload.error, null);
const saved = await a.client.from('profiles').update({ avatar_url: path }).eq('id', a.id).select();
assert.equal(saved.error, null);
const publicUrl = a.client.storage.from('avatars').getPublicUrl(path).data.publicUrl;
assert.equal((await fetch(publicUrl)).status, 200);
step('fotoğraf yüklendi ve herkese açık adresten okunuyor');

const wrongType = await a.client.storage
  .from('avatars')
  .upload(`${a.id}/x.png`, JPEG, { contentType: 'image/png' });
assert.ok(wrongType.error, 'JPEG dışı dosya reddedilmeli');
const tooBig = await a.client.storage
  .from('avatars')
  .upload(`${a.id}/buyuk.jpg`, new Uint8Array(1_100_000), { contentType: 'image/jpeg' });
assert.ok(tooBig.error, '1 MB üstü reddedilmeli');
const intoOther = await b.client.storage
  .from('avatars')
  .upload(`${a.id}/b.jpg`, JPEG, { contentType: 'image/jpeg' });
assert.ok(intoOther.error, 'başkasının klasörüne yükleme reddedilmeli');
const nested = await a.client.storage
  .from('avatars')
  .upload(`${a.id}/alt/c.jpg`, JPEG, { contentType: 'image/jpeg' });
assert.ok(nested.error, 'iç içe klasöre yükleme reddedilmeli');
await b.client.storage.from('avatars').remove([path]);
assert.equal((await fetch(publicUrl)).status, 200, 'başkası fotoğrafı silememeli');
// Faz 3'ten beri profil kartları herkese açık; gizli alanlar ayrı tabloda ve kapalı.
const peek = await b.client.from('profiles').select('full_name').eq('id', a.id).single();
assert.equal(peek.data?.full_name, 'Elif Test');
const secret = await b.client.from('profile_private').select('user_id');
assert.deepEqual(secret.data, []);
await b.client.from('profiles').update({ full_name: 'Ele Geçirildi' }).eq('id', a.id);
const mine = await a.client.from('profiles').select('full_name').eq('id', a.id).single();
assert.equal(mine.data.full_name, 'Elif Test');
step('başka kullanıcı profil kartını görüyor ama değiştiremiyor; gizli alanlar kapalı');

const suggestion = await a.client
  .from('courts')
  .insert({
    name: 'E2E Önerisi',
    city: 'İstanbul',
    district: 'Kadıköy',
    lat: 40.99,
    lng: 29.03,
    surfaces: ['clay', 'hard'],
    has_outdoor: true,
    phone: '+902165550000',
  })
  .select('id, is_verified, surfaces')
  .single();
assert.equal(suggestion.error, null, suggestion.error?.message);
assert.equal(suggestion.data.is_verified, false);
assert.deepEqual(suggestion.data.surfaces, ['hard', 'clay']);
const ownList = await a.client.from('courts').select('id').eq('city', 'İstanbul');
assert.ok(ownList.data.some((court) => court.id === suggestion.data.id));
const othersList = await b.client.from('courts').select('id').eq('id', suggestion.data.id);
assert.deepEqual(othersList.data, []);
const forgedVerify = await a.client
  .from('courts')
  .update({ is_verified: true })
  .eq('id', suggestion.data.id)
  .select('id');
assert.deepEqual(forgedVerify.data, [], 'öneri sahibi kendi önerisini onaylayamamalı');
// Kullanıcı öneriyi silemez; testin bıraktığı satırı yerel servis anahtarı temizler.
const admin = createClient(API_URL, SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const cleaned = await admin.from('courts').delete().eq('id', suggestion.data.id);
assert.equal(cleaned.error, null, cleaned.error?.message);
step('kort önerisi gönderildi; sahibi görüyor, başkası görmüyor, onaylanamıyor');

const anonymous = await fetch(`${API_URL}/functions/v1/delete-account`, {
  method: 'POST',
  headers: { apikey: PUBLISHABLE_KEY },
});
assert.equal(anonymous.status, 401);
for (const token of [PUBLISHABLE_KEY, 'gecersiz.jeton.degeri']) {
  const forged = await fetch(`${API_URL}/functions/v1/delete-account`, {
    method: 'POST',
    headers: { apikey: PUBLISHABLE_KEY, authorization: `Bearer ${token}` },
  });
  assert.equal(forged.status, 401);
}
step('oturumsuz hesap silme reddedildi');

const accessToken = (await a.client.auth.getSession()).data.session.access_token;
const deleted = await a.client.functions.invoke('delete-account', { method: 'POST' });
assert.equal(deleted.error, null, deleted.error?.message);
assert.notEqual((await fetch(publicUrl, { cache: 'no-store' })).status, 200);
assert.ok((await a.client.auth.getUser()).error, 'silinen kullanıcı doğrulanamamalı');
const other = await b.client.from('profiles').select('full_name').eq('id', b.id).single();
assert.equal(other.data.full_name, 'Kerem Test');
const again = await fetch(`${API_URL}/functions/v1/delete-account`, {
  method: 'POST',
  headers: { apikey: PUBLISHABLE_KEY, authorization: `Bearer ${accessToken}` },
});
assert.equal(again.status, 200, 'tekrarlanan silme isteği başarı dönmeli');
step('hesap, profil ve fotoğraf silindi; diğer kullanıcı etkilenmedi');

await b.client.functions.invoke('delete-account', { method: 'POST' });
step('test kullanıcıları temizlendi');
