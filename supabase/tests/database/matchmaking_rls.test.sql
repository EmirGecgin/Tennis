-- Engel, şikâyet, maç teklifi, sohbet ve mesaj fotoğrafları için RLS ve kural testleri.
begin;

create extension if not exists pgtap with schema extensions;

select plan(63);

-- Kullanıcılar: A (İstanbul, orta), B (İstanbul, ileri), C (İstanbul, yeni başlayan),
-- D (Ankara, orta).
insert into auth.users (id, instance_id, aud, role, email)
select id::uuid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', email
from (values
  ('00000000-0000-0000-0000-0000000003a1', 'mm-a@test.local'),
  ('00000000-0000-0000-0000-0000000003b1', 'mm-b@test.local'),
  ('00000000-0000-0000-0000-0000000003c1', 'mm-c@test.local'),
  ('00000000-0000-0000-0000-0000000003d1', 'mm-d@test.local')
) as u (id, email);

insert into public.profiles (id, full_name, city, district, self_level, plays_singles)
values
  ('00000000-0000-0000-0000-0000000003a1', 'Elif Test', 'İstanbul', 'Kadıköy', 'intermediate', true),
  ('00000000-0000-0000-0000-0000000003b1', 'Kerem Test', 'İstanbul', 'Beşiktaş', 'advanced', true),
  ('00000000-0000-0000-0000-0000000003c1', 'Can Test', 'İstanbul', 'Şişli', 'beginner', true),
  ('00000000-0000-0000-0000-0000000003d1', 'Deniz Test', 'Ankara', 'Çankaya', 'intermediate', true);

-- Testler seed verisinden bağımsız olsun (işlem sonunda geri alınır).
delete from public.match_requests;

select ok(
  (select bool_and(relrowsecurity) from pg_class
   where oid in ('public.blocks'::regclass, 'public.reports'::regclass,
                 'public.match_requests'::regclass, 'public.conversations'::regclass,
                 'public.conversation_members'::regclass, 'public.messages'::regclass)),
  'yeni tabloların hepsinde RLS açık'
);
select ok(
  exists (select 1 from pg_publication_tables
          where pubname = 'supabase_realtime' and tablename = 'messages'),
  'mesajlar Realtime ile yayınlanıyor'
);
select is(
  (select count(*)::int from cron.job where jobname = 'expire-match-requests'),
  1,
  'süresi dolan teklifler için zamanlanmış görev var'
);

-- A: teklif gönderir -----------------------------------------------------------
set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000003a1", "role": "authenticated"}';

select is(
  (select full_name from public.profiles where id = '00000000-0000-0000-0000-0000000003b1'),
  'Kerem Test',
  'A, B''nin profilini görür'
);
select lives_ok(
  $$insert into public.match_requests (to_user, type, proposed_times, city, message)
    values ('00000000-0000-0000-0000-0000000003b1', 'singles',
            array[now() + interval '2 days', now() + interval '1 day'], 'İstanbul', 'Cuma?')$$,
  'A, B''ye teklif gönderir'
);
select results_eq(
  $$select status::text, proposed_times[1] < proposed_times[2]
    from public.match_requests where to_user = '00000000-0000-0000-0000-0000000003b1'$$,
  $$values ('pending', true)$$,
  'teklif bekliyor, saatler sıralı'
);
select throws_ok(
  $$insert into public.match_requests (to_user, type, proposed_times, city)
    values ('00000000-0000-0000-0000-0000000003b1', 'practice', array[now() + interval '3 days'], 'İstanbul')$$,
  '23505', null,
  'aynı kişiye ikinci bekleyen teklif gönderilemez'
);
select throws_ok(
  $$insert into public.match_requests (to_user, type, proposed_times, city)
    values ('00000000-0000-0000-0000-0000000003c1', 'singles', array[now() - interval '1 hour'], 'İstanbul')$$,
  '23514', null,
  'geçmiş saat önerilemez'
);
select throws_ok(
  $$insert into public.match_requests (to_user, type, proposed_times, city)
    values ('00000000-0000-0000-0000-0000000003c1', 'singles', array[now() + interval '40 days'], 'İstanbul')$$,
  '23514', null,
  '30 günden ileri saat önerilemez'
);
select throws_ok(
  $$insert into public.match_requests (to_user, type, proposed_times, city)
    values ('00000000-0000-0000-0000-0000000003a1', 'singles', array[now() + interval '1 day'], 'İstanbul')$$,
  '23514', null,
  'kendine teklif gönderilemez'
);
select throws_ok(
  $$insert into public.match_requests (to_user, type, proposed_times, city, status)
    values ('00000000-0000-0000-0000-0000000003c1', 'singles', array[now() + interval '1 day'], 'İstanbul', 'accepted')$$,
  '42501', null,
  'durum istemciden yazılamaz'
);
select throws_ok(
  $$insert into public.match_requests (from_user, to_user, type, proposed_times, city)
    values ('00000000-0000-0000-0000-0000000003b1', '00000000-0000-0000-0000-0000000003c1',
            'singles', array[now() + interval '1 day'], 'İstanbul')$$,
  '42501', null,
  'başkası adına teklif gönderilemez'
);
select lives_ok(
  $$insert into public.match_requests (type, proposed_times, city, district, level_min, level_max, message)
    values ('doubles_fourth', array[now() + interval '1 day'], 'İstanbul', 'Kadıköy',
            'intermediate', 'advanced', 'Çiftlere 4. kişi')$$,
  'A açık ilan verir'
);
select throws_ok(
  $$update public.match_requests set status = 'accepted'$$,
  '42501', null,
  'teklif doğrudan güncellenemez'
);
select throws_ok(
  $$select public.respond_to_match_request(
      (select id from public.match_requests where to_user = '00000000-0000-0000-0000-0000000003b1'),
      'accept', (select proposed_times[1] from public.match_requests
                 where to_user = '00000000-0000-0000-0000-0000000003b1'))$$,
  '42501', null,
  'gönderen kendi teklifini kabul edemez'
);
reset role;

-- C ve D: göremez -----------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000003c1", "role": "authenticated"}';
select is(
  (select count(*)::int from public.match_requests),
  0,
  'C ne A→B teklifini ne de seviyesi dışındaki açık ilanı görür'
);
select throws_ok(
  $$select public.respond_to_match_request(
      (select id from public.match_requests where to_user is null limit 1), 'accept', now())$$,
  'P0002', null,
  'C göremediği ilanı kabul edemez'
);
reset role;

set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000003d1", "role": "authenticated"}';
select is(
  (select count(*)::int from public.match_requests where to_user is null),
  0,
  'başka şehirdeki D açık ilanı görmez'
);
reset role;

-- B: kabul eder ve yazar --------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000003b1", "role": "authenticated"}';

select is(
  (select count(*)::int from public.match_requests),
  2,
  'B kendine gelen teklifi ve seviyesine uyan açık ilanı görür'
);
select throws_ok(
  $$select public.respond_to_match_request(
      (select id from public.match_requests where to_user = '00000000-0000-0000-0000-0000000003b1'),
      'accept', now() + interval '5 days')$$,
  '23514', null,
  'önerilmeyen saat seçilemez'
);
select isnt(
  public.respond_to_match_request(
    (select id from public.match_requests where to_user = '00000000-0000-0000-0000-0000000003b1'),
    'accept',
    (select proposed_times[1] from public.match_requests
     where to_user = '00000000-0000-0000-0000-0000000003b1')),
  null,
  'B teklifi kabul eder, sohbet açılır'
);
select results_eq(
  $$select status::text, accepted_by from public.match_requests
    where to_user = '00000000-0000-0000-0000-0000000003b1' and type = 'singles'$$,
  $$values ('accepted', '00000000-0000-0000-0000-0000000003b1'::uuid)$$,
  'teklif kabul edildi'
);
select throws_ok(
  $$select public.respond_to_match_request(
      (select id from public.match_requests where to_user = '00000000-0000-0000-0000-0000000003b1' and type = 'singles'),
      'decline')$$,
  'P0001', null,
  'kabul edilmiş teklif yeniden yanıtlanamaz'
);
select results_eq(
  $$select is_system, body from public.messages$$,
  $$values (true, 'request_accepted')$$,
  'sohbette sistem mesajı var'
);
select lives_ok(
  $$insert into public.messages (conversation_id, body)
    values ((select id from public.conversations), 'Selam, cuma uygun')$$,
  'B mesaj yazar'
);
select throws_ok(
  $$insert into public.messages (conversation_id, sender_id, body)
    values ((select id from public.conversations), '00000000-0000-0000-0000-0000000003a1', 'Sahte')$$,
  '42501', null,
  'başkası adına mesaj yazılamaz'
);
select throws_ok(
  $$insert into public.messages (conversation_id, is_system, body)
    values ((select id from public.conversations), true, 'request_accepted')$$,
  '42501', null,
  'sistem mesajı istemciden yazılamaz'
);
select throws_ok(
  $$insert into public.messages (conversation_id, body)
    values ((select id from public.conversations), '   ')$$,
  '23514', null,
  'boş mesaj gönderilemez'
);
select lives_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('message-images', (select id from public.conversations)::text || '/foto.jpg')$$,
  'B sohbete fotoğraf yükler'
);
select throws_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('message-images', 'gecersiz/foto.jpg')$$,
  '42501', null,
  'geçersiz yola fotoğraf yüklenemez'
);
select isnt(
  public.respond_to_match_request(
    (select id from public.match_requests where to_user is null),
    'accept',
    (select proposed_times[1] from public.match_requests where to_user is null)),
  null,
  'B açık ilanı kabul eder'
);
select throws_ok(
  $$select public.respond_to_match_request(
      (select id from public.match_requests where type = 'doubles_fourth'), 'accept',
      (select proposed_times[1] from public.match_requests where type = 'doubles_fourth'))$$,
  'P0001', null,
  'alınmış açık ilan ikinci kez kabul edilemez'
);
-- Engelden önce B, A'ya bekleyen bir teklif bırakır.
select lives_ok(
  $$insert into public.match_requests (to_user, type, proposed_times, city)
    values ('00000000-0000-0000-0000-0000000003a1', 'practice', array[now() + interval '3 days'], 'İstanbul')$$,
  'B, A''ya teklif gönderir'
);
reset role;

-- C rolünde sohbet kimliğini göremeyeceği için kimlik önceden saklanır.
create temp table test_ids on commit drop as select id from public.conversations limit 1;
grant select on test_ids to authenticated;

-- C: sohbete giremez -------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000003c1", "role": "authenticated"}';
select is_empty('select 1 from public.messages', 'C başkalarının mesajlarını görmez');
select is(
  public.conversation_has_block((select id from test_ids)),
  false,
  'üyesi olmadığı sohbet için engel bilgisi vermez'
);
select is_empty('select 1 from public.conversations', 'C başkalarının sohbetini görmez');
select throws_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('message-images', (select id::text from test_ids) || '/x.jpg')$$,
  '42501', null,
  'C başkasının sohbetine fotoğraf yükleyemez'
);
reset role;

-- A: okundu, liste, engel, şikâyet ----------------------------------------------------
update public.conversation_members
set last_read_at = now() - interval '1 hour'
where user_id = '00000000-0000-0000-0000-0000000003a1';

set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000003a1", "role": "authenticated"}';

select is(
  (select count(*)::int from public.my_conversations()),
  2,
  'A''nın iki sohbeti var'
);
select is(
  (select sum(unread_count)::int from public.my_conversations()),
  3,
  'okunmamış: iki sistem mesajı ve B''nin mesajı'
);
select lives_ok(
  $$update public.conversation_members set last_read_at = now()
    where user_id = '00000000-0000-0000-0000-0000000003a1'$$,
  'A sohbetleri okundu işaretler'
);
select is(
  (select sum(unread_count)::int from public.my_conversations()),
  0,
  'okunmamış kalmadı'
);
select lives_ok(
  $$update public.conversation_members set last_read_at = '2000-01-01'
    where user_id = '00000000-0000-0000-0000-0000000003a1'$$,
  'okundu bilgisini geri almaya çalışmak hata vermez'
);
select ok(
  (select bool_and(last_read_at > '2001-01-01') from public.conversation_members
   where user_id = '00000000-0000-0000-0000-0000000003a1'),
  'okundu bilgisi geri alınamaz'
);
select is_empty(
  $$update public.conversation_members set last_read_at = now()
    where user_id = '00000000-0000-0000-0000-0000000003b1' returning 1$$,
  'başkasının okundu bilgisi değiştirilemez'
);

select lives_ok(
  $$insert into public.blocks (blocked_id) values ('00000000-0000-0000-0000-0000000003b1')$$,
  'A, B''yi engeller'
);
select is_empty(
  $$select 1 from public.profiles where id = '00000000-0000-0000-0000-0000000003b1'$$,
  'A engellediği B''yi görmez'
);
select is(
  (select count(*)::int from public.my_conversations()),
  0,
  'B ile sohbetler A''nın listesinden gizlenir'
);
select results_eq(
  'select user_id, full_name from public.my_blocked_users()',
  $$values ('00000000-0000-0000-0000-0000000003b1'::uuid, 'Kerem Test')$$,
  'A engellediği kişiyi Ayarlar listesinde adıyla görür'
);
select throws_ok(
  $$insert into public.match_requests (to_user, type, proposed_times, city)
    values ('00000000-0000-0000-0000-0000000003b1', 'practice', array[now() + interval '4 days'], 'İstanbul')$$,
  '42501', null,
  'engellenen kişiye teklif gönderilemez'
);
select lives_ok(
  $$insert into public.reports (target_type, target_id, reason)
    values ('user', '00000000-0000-0000-0000-0000000003b1', 'harassment')$$,
  'A, engellediği B''yi şikâyet edebilir'
);
select throws_ok(
  $$insert into public.reports (target_type, target_id, reason)
    values ('user', '00000000-0000-0000-0000-0000000003b1', 'spam')$$,
  '23505', null,
  'açık şikâyet dururken aynı kişi tekrar şikâyet edilemez'
);
select throws_ok(
  $$insert into public.reports (target_type, target_id, reason)
    values ('message', (select id from public.messages where not is_system limit 1), 'other')$$,
  '23514', null,
  '"diğer" nedeni açıklama ister'
);
select lives_ok(
  $$insert into public.reports (target_type, target_id, reason, details)
    values ('message', (select id from public.messages where not is_system limit 1), 'other', 'Kaba bir dil kullandı')$$,
  'A, B''nin mesajını şikâyet eder'
);
select is_empty(
  $$update public.reports set status = 'dismissed' returning 1$$,
  'şikâyet durumu yalnızca admin''de'
);
reset role;

select is(
  (select status::text from public.match_requests
   where from_user = '00000000-0000-0000-0000-0000000003b1'
     and to_user = '00000000-0000-0000-0000-0000000003a1'),
  'cancelled',
  'engelle aradaki bekleyen teklif iptal oldu'
);

-- B: engellendikten sonra --------------------------------------------------------------
set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000003b1", "role": "authenticated"}';
select is_empty(
  $$select 1 from public.profiles where id = '00000000-0000-0000-0000-0000000003a1'$$,
  'engellenen B de A''yı görmez'
);
select is_empty('select 1 from public.blocks', 'B kendisini kimin engellediğini göremez');
select is_empty('select 1 from public.my_blocked_users()', 'B''nin engellediği kimse yok');
select is_empty('select 1 from public.reports', 'B hakkındaki şikâyetleri göremez');
select throws_ok(
  $$insert into public.messages (conversation_id, body)
    values ((select id from public.conversations limit 1), 'Neden engelledin?')$$,
  '42501', null,
  'engellenen B mesaj atamaz'
);
reset role;

-- A engeli kaldırır.
set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000003a1", "role": "authenticated"}';
delete from public.blocks;
select is(
  (select count(*)::int from public.my_conversations()),
  2,
  'engel kalkınca sohbetler geri gelir'
);
reset role;

-- Süre dolması (zamanlanmış görevin çağırdığı fonksiyon).
insert into public.match_requests (from_user, to_user, type, proposed_times, city)
values ('00000000-0000-0000-0000-0000000003c1', '00000000-0000-0000-0000-0000000003d1',
        'singles', array[now() - interval '2 hours'], 'İstanbul');
select ok(public.expire_match_requests() >= 1, 'süresi dolan teklifler kapanır');
select is(
  (select status::text from public.match_requests
   where from_user = '00000000-0000-0000-0000-0000000003c1'),
  'expired',
  'tüm saatleri geçen teklif expired olur'
);

select * from finish();
rollback;
