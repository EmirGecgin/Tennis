// Yerel Supabase'e karşı uçtan uca maç sonucu akışı (Faz 4): `npm run test:e2e`.
// Teklif → kabulle maç → (saat geçer) → skor → Realtime ile karşı taraf duyar → onay → Elo ve
// güven puanı → profil özeti. Maç saatini beklememek için yalnızca yerelde, servis anahtarıyla
// `scheduled_at` geçmişe alınır.
import assert from 'node:assert/strict';

import { adminClient, signIn, step } from './helpers.mjs';

/** `match`'e uyan ilk Realtime olayı; 8 saniyede gelmezse test düşer. */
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

const a = await signIn('mr-a');
const b = await signIn('mr-b');
const outsider = await signIn('mr-c');
const admin = adminClient();
let matchId = null;

try {
  for (const [user, name] of [
    [a, 'Ada Test'],
    [b, 'Barış Test'],
    [outsider, 'Cem Test'],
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
  const created = await a.client
    .from('matches')
    .select('id, status, player_a, player_b')
    .eq('request_id', sent.data.id)
    .single();
  assert.equal(created.error, null, created.error?.message);
  assert.deepEqual(
    { status: created.data.status, a: created.data.player_a, b: created.data.player_b },
    { status: 'scheduled', a: a.id, b: b.id },
  );
  matchId = created.data.id;
  step('kabulle maç oluştu (gönderen A, kabul eden B)');

  const early = await a.client.rpc('submit_match_result', {
    match_id: matchId,
    score: [
      { a: 6, b: 4 },
      { a: 6, b: 4 },
    ],
  });
  assert.equal(early.error?.hint, 'not_awaiting', 'maç saatinden önce skor girilmemeli');
  const peek = await outsider.client.from('matches').select('id').eq('id', matchId);
  assert.deepEqual(peek.data, [], 'maçı oyuncu olmayan görmemeli');
  step('saatinden önce skor girilmez; maçı yalnızca oyuncular görür');

  // Maç oynandı: saati geçmişe al (yalnızca yerel test).
  const moved = await admin
    .from('matches')
    .update({ scheduled_at: new Date(Date.now() - 2 * 3_600_000).toISOString() })
    .eq('id', matchId);
  assert.equal(moved.error, null, moved.error?.message);

  const bHears = listen(
    b.client,
    'result',
    { event: 'UPDATE', table: 'matches' },
    (payload) => payload.new.id === matchId && payload.new.submitted_by === a.id,
  );
  await bHears.ready;
  const submitted = await a.client.rpc('submit_match_result', {
    match_id: matchId,
    score: [
      { a: 6, b: 4 },
      { a: 7, b: 6, tb: [7, 5] },
    ],
  });
  assert.equal(submitted.error, null, submitted.error?.message);
  const heard = await bHears.event;
  assert.equal(heard.new.winner, a.id, 'kazananı sunucu hesaplamalı');
  step('A skoru girdi, B anında duydu (Realtime)');

  const confirmed = await b.client.rpc('respond_to_match_result', {
    match_id: matchId,
    action: 'confirm',
  });
  assert.equal(confirmed.error, null, confirmed.error?.message);
  const players = await a.client
    .from('profiles')
    .select('id, elo, trust_score')
    .in('id', [a.id, b.id]);
  const byId = Object.fromEntries(players.data.map((p) => [p.id, p]));
  assert.deepEqual(
    [byId[a.id].elo, byId[b.id].elo],
    [1220, 1180],
    'eşit Elo, K=40: kazanan +20, kaybeden −20',
  );
  assert.deepEqual([byId[a.id].trust_score, byId[b.id].trust_score], [100, 100]);
  const history = await a.client.from('elo_history').select('user_id, elo_before, elo_after');
  assert.deepEqual(history.data, [{ user_id: a.id, elo_before: 1200, elo_after: 1220 }]);
  step('B onayladı: Elo 1220 / 1180, Elo geçmişi yalnızca sahibine görünüyor');

  const stats = await outsider.client.rpc('player_match_stats', { target: a.id });
  assert.deepEqual(stats.data, [{ wins: 1, losses: 0, played: 1 }]);
  const recent = await outsider.client.rpc('player_recent_matches', { target: b.id });
  assert.deepEqual(recent.data[0].score, [
    { a: 4, b: 6 },
    { a: 6, b: 7, tb: [5, 7] },
  ]);
  step('profil özeti: galibiyet sayısı ve skor oyuncunun tarafından');

  const again = await b.client.rpc('respond_to_match_result', {
    match_id: matchId,
    action: 'confirm',
  });
  assert.equal(again.error?.hint, 'not_awaiting', 'aynı sonuç iki kez onaylanmamalı');
  step('onaylanmış sonuç tekrar işlenmez');
} finally {
  // Maçlar hesap silinince karşı tarafın geçmişinde kalır; test kendi bıraktığını siler.
  if (matchId) await admin.from('matches').delete().eq('id', matchId);
  for (const user of [a, b, outsider]) {
    await user.client.functions.invoke('delete-account', { method: 'POST' });
  }
  step('test kullanıcıları temizlendi');
}
process.exit(0);
