// Yerel Supabase'e karşı uçtan uca hoca akışı (Faz 5): `npm run test:e2e`.
// Hoca profil açar (galeri fotoğrafıyla) → doğrulama ister (belgesiz) → admin onaylar → rozet;
// öğrenci şehrin listesinde bulur, detayı açar (görüntülenme), deneme dersi ister → hoca yanıt
// vermeden yorum yazamaz → hoca yanıtlar → yorum ve puan → hoca paneli sayıları → hesap
// silinince galeri de gider.
import assert from 'node:assert/strict';

import { adminClient, JPEG, signIn, step } from './helpers.mjs';

const LISTING =
  'user_id, verification_status, rating_avg, rating_count, profile:profiles!coach_profiles_user_id_fkey!inner(full_name, city)';

const coach = await signIn('cf-coach');
const student = await signIn('cf-student');
const admin = adminClient();
let galleryPath = null;
let coachDeleted = false;

try {
  for (const [user, name, role] of [
    [coach, 'Hoca Test', 'coach'],
    [student, 'Öğrenci Test', 'player'],
  ]) {
    const { error } = await user.client.from('profiles').insert({
      id: user.id,
      full_name: name,
      city: 'İstanbul',
      district: 'Kadıköy',
      self_level: 'advanced',
      plays_singles: true,
      role,
    });
    assert.equal(error, null, error?.message);
  }

  galleryPath = `${coach.id}/kapak.jpg`;
  const uploaded = await coach.client.storage
    .from('coach-gallery')
    .upload(galleryPath, JPEG, { contentType: 'image/jpeg' });
  assert.equal(uploaded.error, null, uploaded.error?.message);
  const foreign = await student.client.storage
    .from('coach-gallery')
    .upload(`${coach.id}/sahte.jpg`, JPEG, { contentType: 'image/jpeg' });
  assert.ok(foreign.error, 'başkasının galeri klasörüne yazılmamalı');

  const notCoach = await student.client.from('coach_profiles').insert({
    user_id: student.id,
    headline: 'Ben de hocayım aslında',
    description: 'Oyuncu rolündeki kullanıcı hoca profili açamamalı, bu metin yeterince uzun.',
    price_min: 500,
    price_max: 500,
    districts: ['Kadıköy'],
  });
  assert.equal(notCoach.error?.hint, 'not_coach', 'oyuncu hoca profili açamamalı');

  const created = await coach.client.from('coach_profiles').insert({
    user_id: coach.id,
    headline: 'Test hocası, servis ve taktik',
    description: 'Uçtan uca test için açılan ilan. Sertifika yok; kulüp bilgisi profilde yazıyor.',
    price_min: 800,
    price_max: 1000,
    districts: ['Kadıköy', 'Üsküdar'],
    gallery: [galleryPath],
  });
  assert.equal(created.error, null, created.error?.message);
  step('hoca profil açtı (sertifikasız, galeri fotoğrafıyla); oyuncu açamaz');

  const requested = await coach.client.rpc('request_coach_verification');
  assert.equal(requested.error, null, requested.error?.message);
  const selfApprove = await coach.client.rpc('review_coach_verification', {
    coach: coach.id,
    approve: true,
  });
  assert.equal(selfApprove.error?.code, '42501', 'hoca kendini onaylayamamalı');
  const approved = await admin.rpc('review_coach_verification', { coach: coach.id, approve: true });
  assert.equal(approved.error, null, approved.error?.message);
  step('belgesiz doğrulama istendi; hoca kendini onaylayamaz, admin onayladı');

  const list = await student.client
    .from('coach_profiles')
    .select(LISTING)
    .eq('is_listed', true)
    .eq('profile.city', 'İstanbul');
  assert.equal(list.error, null, list.error?.message);
  const listed = list.data.find((row) => row.user_id === coach.id);
  assert.ok(listed, 'hoca şehrin listesinde olmalı');
  assert.equal(listed.verification_status, 'verified');
  assert.equal(listed.profile.full_name, 'Hoca Test');
  step('öğrenci hocayı şehrin listesinde doğrulanmış rozetle buldu');

  for (let i = 0; i < 2; i += 1) {
    const viewed = await student.client.rpc('record_coach_view', { coach: coach.id });
    assert.equal(viewed.error, null, viewed.error?.message);
  }
  await coach.client.rpc('record_coach_view', { coach: coach.id });

  const conversation = await student.client.rpc('start_coach_conversation', {
    coach: coach.id,
    trial: true,
  });
  assert.equal(conversation.error, null, conversation.error?.message);
  const again = await student.client.rpc('start_coach_conversation', {
    coach: coach.id,
    trial: true,
  });
  assert.equal(again.data, conversation.data, 'aynı çift için aynı sohbet dönmeli');
  const system = await coach.client
    .from('messages')
    .select('body, is_system')
    .eq('conversation_id', conversation.data);
  assert.deepEqual(system.data, [{ body: 'trial_requested', is_system: true }]);
  step('deneme dersi istendi: tek sohbet, 24 saatte bir sistem mesajı');

  const early = await student.client.from('reviews').insert({ coach_id: coach.id, rating: 5 });
  assert.equal(early.error?.code, '42501', 'hoca yanıt vermeden yorum yazılmamalı');
  const reply = await coach.client
    .from('messages')
    .insert({ conversation_id: conversation.data, body: 'Cumartesi 10:00 uygun.' });
  assert.equal(reply.error, null, reply.error?.message);
  const can = await student.client.rpc('can_review_coach', { coach: coach.id });
  assert.equal(can.data, true);
  const review = await student.client
    .from('reviews')
    .insert({ coach_id: coach.id, rating: 4, comment: 'Servisim düzeldi.' })
    .select('id')
    .single();
  assert.equal(review.error, null, review.error?.message);
  const second = await student.client.from('reviews').insert({ coach_id: coach.id, rating: 1 });
  assert.ok(second.error, 'kişi başı tek yorum');
  const edited = await student.client
    .from('reviews')
    .update({ rating: 5 })
    .eq('id', review.data.id);
  assert.equal(edited.error, null, edited.error?.message);
  const rated = await student.client
    .from('coach_profiles')
    .select('rating_avg, rating_count')
    .eq('user_id', coach.id)
    .single();
  assert.deepEqual(rated.data, { rating_avg: 5, rating_count: 1 });
  step('hoca yanıtlamadan yorum yok; yanıtlayınca tek yorum, düzenleyince puan 5,0');

  const stats = await coach.client.rpc('my_coach_stats').single();
  assert.deepEqual(stats.data, { views_30d: 1, conversations_30d: 1 });
  step('hoca paneli: görüntülenme günde bir, kendini saymaz; 1 yeni sohbet');

  const deleted = await coach.client.functions.invoke('delete-account', { method: 'POST' });
  assert.equal(deleted.error, null, deleted.error?.message);
  coachDeleted = true;
  const leftovers = await admin.storage.from('coach-gallery').list(coach.id);
  assert.deepEqual(leftovers.data, [], 'hesap silinince galeri de silinmeli');
  const gone = await student.client
    .from('coach_profiles')
    .select('user_id')
    .eq('user_id', coach.id);
  assert.deepEqual(gone.data, [], 'silinen hocanın ilanı kalmamalı');
  step('hoca hesabını sildi: ilan ve galeri gitti');
} finally {
  if (!coachDeleted) {
    if (galleryPath) await admin.storage.from('coach-gallery').remove([galleryPath]);
    await coach.client.functions.invoke('delete-account', { method: 'POST' });
  }
  await student.client.functions.invoke('delete-account', { method: 'POST' });
  step('test kullanıcıları temizlendi');
}
process.exit(0);
