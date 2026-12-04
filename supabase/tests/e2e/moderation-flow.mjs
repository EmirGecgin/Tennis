// Yerel Supabase'e karşı uçtan uca moderasyon akışı (Faz 6A): `npm run test:e2e`.
// İtiraz → admin maçı iptal eder (Elo değişmez) → şikâyet edilen mesajı admin kaldırır (kopyası
// kalır) → askıya alınan kişi yazamaz, profili görünmez → askı kalkınca yazabilir.
// Admin rolünü yalnızca yerelde, servis anahtarıyla veriyoruz (istemci veremez).
import assert from 'node:assert/strict';

import { adminClient, signIn, step } from './helpers.mjs';

const a = await signIn('mod-a');
const b = await signIn('mod-b');
const mod = await signIn('mod-admin');
const service = adminClient();
let matchId = null;

try {
  for (const [user, name] of [
    [a, 'Ada Test'],
    [b, 'Barış Test'],
    [mod, 'Yönetici Test'],
  ]) {
    const { error } = await user.client.from('profiles').insert({
      id: user.id,
      full_name: name,
      city: 'İstanbul',
      district: 'Kadıköy',
      self_level: 'intermediate',
      plays_singles: true,
    });
    assert.equal(error, null, error?.message);
  }

  const selfPromote = await b.client.from('profiles').update({ role: 'admin' }).eq('id', b.id);
  assert.ok(selfPromote.error, 'istemci kendini admin yapamamalı');
  const promoted = await service.from('profiles').update({ role: 'admin' }).eq('id', mod.id);
  assert.equal(promoted.error, null, promoted.error?.message);
  const notAdmin = await a.client.rpc('admin_counts');
  assert.equal(notAdmin.error?.code, '42501', 'admin olmayan admin fonksiyonu çağıramamalı');
  const counts = await mod.client.rpc('admin_counts');
  assert.equal(counts.error, null, counts.error?.message);
  step('admin rolü istemciden verilemez; admin fonksiyonları yalnızca admin’e açık');

  // Teklif → kabul → maç ve sohbet.
  const when = new Date(Date.now() + 2 * 86_400_000);
  when.setUTCMinutes(0, 0, 0);
  const sent = await a.client
    .from('match_requests')
    .insert({
      to_user: b.id,
      type: 'singles',
      proposed_times: [when.toISOString()],
      city: 'İstanbul',
    })
    .select('id')
    .single();
  assert.equal(sent.error, null, sent.error?.message);
  const accepted = await b.client.rpc('respond_to_match_request', {
    request_id: sent.data.id,
    action: 'accept',
    chosen_time: when.toISOString(),
  });
  assert.equal(accepted.error, null, accepted.error?.message);
  const conversation = accepted.data;
  const match = await a.client.from('matches').select('id').eq('request_id', sent.data.id).single();
  assert.equal(match.error, null, match.error?.message);
  matchId = match.data.id;

  // Maç oynandı (yalnızca yerel): A skor girer, B itiraz eder, admin iptal eder.
  const moved = await service
    .from('matches')
    .update({ scheduled_at: new Date(Date.now() - 2 * 3_600_000).toISOString() })
    .eq('id', matchId);
  assert.equal(moved.error, null, moved.error?.message);
  const submitted = await a.client.rpc('submit_match_result', {
    match_id: matchId,
    score: [
      { a: 6, b: 0 },
      { a: 6, b: 0 },
    ],
  });
  assert.equal(submitted.error, null, submitted.error?.message);
  const disputed = await b.client.rpc('respond_to_match_result', {
    match_id: matchId,
    action: 'dispute',
    reason: 'Skor yanlış girildi',
  });
  assert.equal(disputed.error, null, disputed.error?.message);
  const queue = await mod.client.rpc('admin_disputed_matches');
  assert.ok(
    queue.data.some((m) => m.match_id === matchId),
    'itirazlı maç admin listesinde olmalı',
  );
  const voided = await mod.client.rpc('admin_resolve_dispute', {
    target_match: matchId,
    outcome: 'void',
  });
  assert.equal(voided.error, null, voided.error?.message);
  const afterVoid = await a.client.from('matches').select('status').eq('id', matchId).single();
  assert.equal(afterVoid.data.status, 'cancelled');
  const elos = await a.client.from('profiles').select('id, elo').in('id', [a.id, b.id]);
  assert.deepEqual(
    elos.data.map((p) => p.elo),
    [1200, 1200],
    'iptal edilen maç Elo’yu değiştirmemeli',
  );
  const history = await service.from('elo_history').select('user_id').eq('match_id', matchId);
  assert.deepEqual(history.data, []);
  step('itiraz → admin iptal etti: maç iptal, Elo 1200 / 1200, geçmiş yok');

  // Şikâyet → admin mesajı kaldırır, kopyası şikâyette kalır.
  const bad = await b.client
    .from('messages')
    .insert({ conversation_id: conversation, body: 'Kaba bir mesaj' })
    .select('id')
    .single();
  assert.equal(bad.error, null, bad.error?.message);
  const reported = await a.client
    .from('reports')
    .insert({ target_type: 'message', target_id: bad.data.id, reason: 'harassment' })
    .select('id')
    .single();
  assert.equal(reported.error, null, reported.error?.message);
  const notMine = await a.client.rpc('admin_resolve_report', {
    report: reported.data.id,
    action: 'remove',
  });
  assert.equal(notMine.error?.code, '42501', 'şikâyeti admin olmayan kapatamamalı');
  const removed = await mod.client.rpc('admin_resolve_report', {
    report: reported.data.id,
    action: 'remove',
    note: 'Taciz',
  });
  assert.equal(removed.error, null, removed.error?.message);
  const gone = await a.client.from('messages').select('id').eq('id', bad.data.id);
  assert.deepEqual(gone.data, [], 'kaldırılan mesaj sohbette görünmemeli');
  const actioned = await mod.client.rpc('admin_reports', { report_status: 'actioned' });
  const row = actioned.data.find((r) => r.report_id === reported.data.id);
  assert.equal(row?.target_text, 'Kaba bir mesaj', 'mesajın kopyası kanıt olarak kalmalı');
  assert.equal(row?.target_removed, true);
  step('şikâyet edilen mesajı admin kaldırdı; kopyası "işlem yapıldı"da duruyor');

  // Askıya alma: B yazamaz, profili başkasına görünmez, nedeni kendisi görür.
  const notAllowed = await a.client.rpc('admin_suspend_user', {
    target: b.id,
    until: new Date(Date.now() + 86_400_000).toISOString(),
    reason: 'Taciz',
  });
  assert.equal(notAllowed.error?.code, '42501', 'oyuncu başkasını askıya alamamalı');
  const suspended = await mod.client.rpc('admin_suspend_user', {
    target: b.id,
    until: new Date(Date.now() + 86_400_000).toISOString(),
    reason: 'Sohbette taciz',
  });
  assert.equal(suspended.error, null, suspended.error?.message);
  const blockedWrite = await b.client
    .from('messages')
    .insert({ conversation_id: conversation, body: 'Askıdayken yazıyorum' });
  assert.equal(blockedWrite.error?.code, '42501', 'askıdaki kişi mesaj yazamamalı');
  assert.equal(blockedWrite.error?.hint, 'suspended');
  const blockedRequest = await b.client.from('match_requests').insert({
    to_user: a.id,
    type: 'singles',
    proposed_times: [when.toISOString()],
    city: 'İstanbul',
  });
  assert.ok(blockedRequest.error, 'askıdaki kişi teklif gönderememeli');
  const hidden = await a.client.from('profiles').select('id').eq('id', b.id);
  assert.deepEqual(hidden.data, [], 'askıdakinin profili başkalarına görünmemeli');
  const own = await b.client.rpc('my_suspension');
  assert.equal(own.error, null, own.error?.message);
  assert.equal([own.data].flat()[0]?.reason, 'Sohbette taciz');
  const feedback = await b.client
    .from('feedback')
    .insert({ body: 'Askıma itiraz ediyorum', platform: 'ios' });
  assert.equal(feedback.error, null, 'askıdaki kişi geri bildirim yazabilmeli');
  step('askıya alınan kişi yazamıyor, profili gizli, nedeni görüyor, "Bize yaz" açık');

  const lifted = await mod.client.rpc('admin_unsuspend_user', { target: b.id });
  assert.equal(lifted.error, null, lifted.error?.message);
  const writesAgain = await b.client
    .from('messages')
    .insert({ conversation_id: conversation, body: 'Özür dilerim' });
  assert.equal(writesAgain.error, null, writesAgain.error?.message);
  const visible = await a.client.from('profiles').select('id').eq('id', b.id);
  assert.equal(visible.data.length, 1);
  step('askı kalkınca yazabiliyor ve görünüyor');
} finally {
  if (matchId) await service.from('matches').delete().eq('id', matchId);
  await service.from('feedback').delete().eq('user_id', b.id);
  await service.from('reports').delete().eq('reporter_id', a.id);
  for (const user of [a, b, mod]) {
    await user.client.functions.invoke('delete-account', { method: 'POST' });
  }
  step('test kullanıcıları temizlendi');
}
process.exit(0);
