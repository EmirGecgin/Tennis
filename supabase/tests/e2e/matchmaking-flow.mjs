// Yerel Supabase'e karşı uçtan uca eşleşme akışı (Faz 3): `npm run test:e2e`.
// Bul → teklif → anında bildirim → kabul → sohbet (Realtime, okundu, fotoğraf) → engel.
import assert from 'node:assert/strict';

import { adminClient, JPEG, signIn, step } from './helpers.mjs';

/**
 * Realtime aboneliği açar. `ready`: abonelik kuruldu (önce beklenmezse olay kaçabilir).
 * `event`: `match`'e uyan ilk olay (gecikmeli eski olaylar atlanır); 8 saniyede gelmezse test düşer.
 */
function listen(client, name, filter, match = () => true) {
  let markReady;
  const ready = new Promise((resolve) => (markReady = resolve));
  const event = new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Realtime olayı gelmedi: ${name}`)), 8000);
    const channel = client
      .channel(`${name}-${Date.now()}`)
      .on('postgres_changes', { schema: 'public', ...filter }, (payload) => {
        if (!match(payload)) return;
        clearTimeout(timer);
        void client.removeChannel(channel);
        resolve(payload);
      })
      .subscribe((state) => {
        if (state === 'SUBSCRIBED') markReady();
      });
  });
  return { ready, event };
}

const a = await signIn('mm-a');
const b = await signIn('mm-b');
const outsider = await signIn('mm-c');
let conversation = null;
const imagePath = () => `${conversation}/foto.jpg`;

try {
  for (const [user, name, district, availability] of [
    [a, 'Elif Test', 'Kadıköy', { tue: ['evening'] }],
    [b, 'Kerem Test', 'Beşiktaş', { tue: ['evening'], sat: ['morning'] }],
  ]) {
    const { error } = await user.client.from('profiles').insert({
      id: user.id,
      full_name: name,
      city: 'İstanbul',
      district,
      self_level: 'intermediate',
      plays_singles: true,
      availability,
    });
    assert.equal(error, null, error?.message);
  }
  const found = await a.client.from('profiles').select('id, full_name').eq('city', 'İstanbul');
  assert.ok(
    found.data.some((p) => p.id === b.id),
    "A, Keşfet listesinde B'yi görmeli",
  );
  step('iki oyuncu aynı şehirde birbirini görüyor');

  // B gelen teklifi anında duymalı.
  const incoming = listen(b.client, 'incoming', { event: 'INSERT', table: 'match_requests' });
  await incoming.ready;
  const times = [1, 2].map((days) => {
    const d = new Date(Date.now() + days * 86_400_000);
    d.setUTCMinutes(0, 0, 0);
    return d.toISOString();
  });
  const sent = await a.client
    .from('match_requests')
    .insert({
      to_user: b.id,
      type: 'singles',
      proposed_times: times,
      city: 'İstanbul',
      message: 'Salı akşamı?',
    })
    .select('id')
    .single();
  assert.equal(sent.error, null, sent.error?.message);
  const event = await incoming.event;
  assert.equal(event.new.id, sent.data.id);
  step('teklif gönderildi; alıcıya anında düştü (Realtime)');

  const accepted = await b.client.rpc('respond_to_match_request', {
    request_id: sent.data.id,
    action: 'accept',
    chosen_time: times[0],
  });
  assert.equal(accepted.error, null, accepted.error?.message);
  conversation = accepted.data;
  const again = await b.client.rpc('respond_to_match_request', {
    request_id: sent.data.id,
    action: 'accept',
    chosen_time: times[0],
  });
  assert.equal(again.error?.hint, 'not_pending', 'kabul edilen teklif ikinci kez kabul edilmemeli');
  const list = await a.client.rpc('my_conversations');
  assert.ok(list.data.some((c) => c.conversation_id === conversation));
  step('B kabul etti; sohbet ikisinin listesinde');

  const newMessage = listen(
    a.client,
    'messages',
    { event: 'INSERT', table: 'messages', filter: `conversation_id=eq.${conversation}` },
    (payload) => !payload.new.is_system,
  );
  await newMessage.ready;
  const msg = await b.client
    .from('messages')
    .insert({ conversation_id: conversation, body: 'Kort ben ayarlarım' })
    .select('id, created_at')
    .single();
  assert.equal(msg.error, null, msg.error?.message);
  assert.equal((await newMessage.event).new.body, 'Kort ben ayarlarım');
  let unread = (await a.client.rpc('my_conversations')).data.find(
    (c) => c.conversation_id === conversation,
  );
  assert.ok(unread.unread_count >= 1, 'A için okunmamış mesaj olmalı');
  step("B yazdı; mesaj A'ya anında geldi, okunmamış sayıldı");

  const readEvent = listen(b.client, 'read', {
    event: 'UPDATE',
    table: 'conversation_members',
    filter: `conversation_id=eq.${conversation}`,
  });
  await readEvent.ready;
  const read = await a.client
    .from('conversation_members')
    .update({ last_read_at: new Date().toISOString() })
    .eq('conversation_id', conversation)
    .eq('user_id', a.id);
  assert.equal(read.error, null);
  await readEvent.event;
  unread = (await a.client.rpc('my_conversations')).data.find(
    (c) => c.conversation_id === conversation,
  );
  assert.equal(unread.unread_count, 0);
  step("A okudu; okundu bilgisi B'ye anında gitti");

  const upload = await a.client.storage
    .from('message-images')
    .upload(imagePath(), JPEG, { contentType: 'image/jpeg' });
  assert.equal(upload.error, null, upload.error?.message);
  await a.client
    .from('messages')
    .insert({ conversation_id: conversation, image_path: imagePath() });
  const signed = await b.client.storage.from('message-images').createSignedUrl(imagePath(), 60);
  assert.equal(signed.error, null);
  assert.equal((await fetch(signed.data.signedUrl)).status, 200);
  const peek = await outsider.client.storage
    .from('message-images')
    .createSignedUrl(imagePath(), 60);
  assert.ok(peek.error, 'sohbet dışından fotoğrafa erişilmemeli');
  step('fotoğraf yalnızca sohbet üyelerine açık');

  const blocked = await a.client.from('blocks').insert({ blocked_id: b.id });
  assert.equal(blocked.error, null);
  const hidden = await b.client.from('profiles').select('id').eq('id', a.id);
  assert.deepEqual(hidden.data, []);
  const denied = await b.client
    .from('messages')
    .insert({ conversation_id: conversation, body: 'Neden?' });
  assert.ok(denied.error, 'engellenen mesaj atamamalı');
  const aList = await a.client.rpc('my_conversations');
  assert.ok(
    !aList.data.some((c) => c.conversation_id === conversation),
    "sohbet A'nın listesinden gizlenmeli",
  );
  const report = await a.client
    .from('reports')
    .insert({ target_type: 'user', target_id: b.id, reason: 'harassment' });
  assert.equal(report.error, null, report.error?.message);
  step("A, B'yi engelledi ve şikâyet etti; B görünmez ve yazamaz");
} finally {
  // Temizlik test düşse de çalışır: sohbet ve fotoğraf yerel servis anahtarıyla, hesaplar
  // kendi silme fonksiyonlarıyla kaldırılır.
  const admin = adminClient();
  if (conversation) {
    await admin.storage.from('message-images').remove([imagePath()]);
    await admin.from('conversations').delete().eq('id', conversation);
  }
  await admin.from('reports').delete().eq('target_id', b.id);
  for (const user of [a, b, outsider]) {
    await user.client.functions.invoke('delete-account', { method: 'POST' });
  }
  step('test kullanıcıları temizlendi');
}
process.exit(0);
