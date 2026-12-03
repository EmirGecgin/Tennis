-- Bildirimler, push adresleri ve tercih testleri (docs/plans/faz-6.md, adım 1).
begin;

create extension if not exists pgtap with schema extensions;

select plan(39);

-- A ve B oyuncu, C üçüncü kişi, H hoca, Y admin.
insert into auth.users (id, instance_id, aud, role, email)
select id::uuid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', email
from (values
  ('00000000-0000-0000-0000-0000000006a1', 'nt-a@test.local'),
  ('00000000-0000-0000-0000-0000000006b1', 'nt-b@test.local'),
  ('00000000-0000-0000-0000-0000000006c1', 'nt-c@test.local'),
  ('00000000-0000-0000-0000-0000000006d1', 'nt-h@test.local'),
  ('00000000-0000-0000-0000-0000000006e1', 'nt-y@test.local')
) as u (id, email);

insert into public.profiles (id, full_name, city, district, self_level, plays_singles, role)
values
  ('00000000-0000-0000-0000-0000000006a1', 'Aslı Test', 'İstanbul', 'Kadıköy', 'intermediate', true, 'player'),
  ('00000000-0000-0000-0000-0000000006b1', 'Burak Test', 'İstanbul', 'Kadıköy', 'intermediate', true, 'player'),
  ('00000000-0000-0000-0000-0000000006c1', 'Cansu Test', 'İstanbul', 'Şişli', 'intermediate', true, 'player'),
  ('00000000-0000-0000-0000-0000000006d1', 'Hakan Hoca', 'İstanbul', 'Kadıköy', 'pro', true, 'coach'),
  ('00000000-0000-0000-0000-0000000006e1', 'Yasemin Admin', 'İstanbul', 'Şişli', 'advanced', true, 'admin');

-- Testler seed verisinden bağımsız olsun (işlem sonunda geri alınır).
delete from public.notifications;
delete from public.matches;
delete from public.match_requests;

create temporary table ids (name text primary key, id uuid not null);
grant select, insert on ids to authenticated;

-- Kısaltma: kullanıcının bildirimleri (sunucu gözüyle).
create function pg_temp.kinds(target uuid)
returns text
language sql
as $$
  select coalesce(string_agg(kind::text || ':' || push_status::text, ',' order by created_at, kind), '')
  from public.notifications where user_id = target;
$$;

-- Yapı ---------------------------------------------------------------------------

select ok(
  (select bool_and(relrowsecurity) from pg_class
   where oid in ('public.notifications'::regclass, 'public.push_tokens'::regclass)),
  'bildirim tablolarında RLS açık'
);
select is(
  (select count(*)::int from cron.job where jobname = 'process-notifications'),
  1,
  'bildirimler için zamanlanmış görev var'
);
select ok(
  exists (select 1 from pg_publication_tables
          where pubname = 'supabase_realtime' and tablename = 'notifications'),
  'bildirimler Realtime ile yayınlanıyor'
);
select hasnt_column('public', 'profile_private', 'expo_push_token', 'eski tekil push alanı kalktı');

-- Push adresleri -------------------------------------------------------------------

set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000006a1", "role": "authenticated"}';

select lives_ok(
  $$select public.register_push_token('ExponentPushToken[telefon-a]', 'ios')$$,
  'kullanıcı push adresini kaydeder'
);
select throws_ok(
  $$select public.register_push_token('herhangi-bir-sey', 'ios')$$,
  '23514', null,
  'Expo biçiminde olmayan adres reddedilir'
);
select throws_ok(
  $$select * from public.push_tokens$$,
  '42501', null,
  'istemci push adreslerini okuyamaz'
);
select throws_ok(
  $$select public.notify('00000000-0000-0000-0000-0000000006b1', 'message', '{}')$$,
  '42501', null,
  'istemci bildirim üretemez'
);
select throws_ok(
  $$insert into public.notifications (user_id, kind) values ('00000000-0000-0000-0000-0000000006b1', 'message')$$,
  '42501', null,
  'istemci bildirim tablosuna yazamaz'
);

-- Aynı telefon B'nin hesabına geçti.
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000006b1", "role": "authenticated"}';
select public.register_push_token('ExponentPushToken[telefon-a]', 'ios');
select public.register_push_token('ExponentPushToken[telefon-b]', 'android');
-- Başkasının adresini silemez.
select public.unregister_push_token('ExponentPushToken[telefon-x]');

reset role;
select results_eq(
  $$select token, user_id from public.push_tokens where token like 'ExponentPushToken[telefon-%' order by token$$,
  $$values ('ExponentPushToken[telefon-a]'::text, '00000000-0000-0000-0000-0000000006b1'::uuid),
           ('ExponentPushToken[telefon-b]'::text, '00000000-0000-0000-0000-0000000006b1'::uuid)$$,
  'telefon başka hesaba geçince adres yeni hesaba taşınır'
);

set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000006b1", "role": "authenticated"}';
select public.unregister_push_token('ExponentPushToken[telefon-b]');
reset role;
select is(
  (select count(*)::int from public.push_tokens where user_id = '00000000-0000-0000-0000-0000000006b1'),
  1,
  'çıkışta kendi adresi silinir'
);
-- A'ya yeniden telefon (A'nın push'u gidecek, C'nin telefonu yok).
insert into public.push_tokens (token, user_id, platform)
values ('ExponentPushToken[telefon-a2]', '00000000-0000-0000-0000-0000000006a1', 'ios'),
       ('ExponentPushToken[telefon-h]', '00000000-0000-0000-0000-0000000006d1', 'ios');

-- Teklifler --------------------------------------------------------------------------

set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000006a1", "role": "authenticated"}';
with r as (
  insert into public.match_requests (to_user, type, proposed_times, city)
  values ('00000000-0000-0000-0000-0000000006b1', 'singles', array[now() + interval '3 days'], 'İstanbul')
  returning id
)
insert into ids select 'teklif', id from r;
with r as (
  insert into public.match_requests (to_user, type, proposed_times, city)
  values ('00000000-0000-0000-0000-0000000006c1', 'singles', array[now() + interval '4 days'], 'İstanbul')
  returning id
)
insert into ids select 'teklif-c', id from r;

reset role;
select is(pg_temp.kinds('00000000-0000-0000-0000-0000000006b1'), 'request_received:pending', 'teklif alan bildirim alır; telefonu var, push bekliyor');
select is(pg_temp.kinds('00000000-0000-0000-0000-0000000006c1'), 'request_received:skipped', 'telefonu olmayana push gitmez ama merkezde görünür');
select is(
  (select payload ->> 'name' from public.notifications where user_id = '00000000-0000-0000-0000-0000000006b1'),
  'Aslı Test',
  'bildirimde gönderenin adı var'
);

set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000006c1", "role": "authenticated"}';
select public.respond_to_match_request((select id from ids where name = 'teklif-c'), 'decline');
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000006b1", "role": "authenticated"}';
insert into ids
select 'sohbet', public.respond_to_match_request(
  (select id from ids where name = 'teklif'), 'accept',
  (select proposed_times[1] from public.match_requests where id = (select id from ids where name = 'teklif'))
);

reset role;
select is(pg_temp.kinds('00000000-0000-0000-0000-0000000006a1'), 'request_accepted:pending', 'kabulde gönderen bildirim alır, retten bildirim yok');
select is(
  (select count(*)::int from public.notifications where kind = 'message'),
  0,
  'kabuldeki sistem mesajı ayrıca mesaj bildirimi üretmez'
);

-- Mesajlar ----------------------------------------------------------------------------

set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000006b1", "role": "authenticated"}';
insert into public.messages (conversation_id, body)
values ((select id from ids where name = 'sohbet'), 'Selam, kortu ben ayarlarım.');

reset role;
select is(
  (select kind::text || ':' || push_status::text || ':' || (payload ->> 'preview')
   from public.notifications where user_id = '00000000-0000-0000-0000-0000000006a1' and kind = 'message'),
  'message:pending:Selam, kortu ben ayarlarım.',
  'mesaj karşı tarafa bildirim olur, önizlemesiyle'
);
select is(
  (select count(*)::int from public.notifications
   where user_id = '00000000-0000-0000-0000-0000000006b1' and kind = 'message'),
  0,
  'gönderen kendi mesajı için bildirim almaz'
);

-- Push gitti; 3 dakika içinde gelen ikinci mesaj aynı satırı tazeler, push göndermez.
update public.notifications set push_status = 'sent', pushed_at = now()
where user_id = '00000000-0000-0000-0000-0000000006a1' and kind = 'message';

set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000006b1", "role": "authenticated"}';
insert into public.messages (conversation_id, body)
values ((select id from ids where name = 'sohbet'), 'Saat 18 uyar mı?');

reset role;
select results_eq(
  $$select push_status::text, payload ->> 'preview' from public.notifications
    where user_id = '00000000-0000-0000-0000-0000000006a1' and kind = 'message'$$,
  $$values ('skipped'::text, 'Saat 18 uyar mı?'::text)$$,
  'sohbet başına tek satır; 3 dakika içinde ikinci push yok'
);

-- Okundu bilgisi geçmişe kayarsa (3 dakika geçti) yeni mesaj yine push olur.
update public.notifications set pushed_at = now() - interval '4 minutes'
where user_id = '00000000-0000-0000-0000-0000000006a1' and kind = 'message';
set local role authenticated;
insert into public.messages (conversation_id, body)
values ((select id from ids where name = 'sohbet'), 'Bir de top getir.');
reset role;
select is(
  (select push_status::text from public.notifications
   where user_id = '00000000-0000-0000-0000-0000000006a1' and kind = 'message'),
  'pending',
  '3 dakika geçince yeni mesaj yine push olur'
);

-- A sohbeti açtı: o sohbetin bildirimi okunur.
set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000006a1", "role": "authenticated"}';
update public.conversation_members set last_read_at = now()
where conversation_id = (select id from ids where name = 'sohbet') and user_id = '00000000-0000-0000-0000-0000000006a1';
select ok(
  (select read_at is not null from public.notifications where kind = 'message'),
  'sohbet okununca bildirimi de okunur'
);

-- Merkez: yalnızca kendi bildirimleri; okundu dışında bir şey değiştiremez.
select is(
  (select count(*)::int from public.notifications where user_id <> '00000000-0000-0000-0000-0000000006a1'),
  0,
  'başkasının bildirimini göremez'
);
select lives_ok(
  $$update public.notifications set read_at = now() where read_at is null$$,
  'hepsini okundu yapabilir'
);
select is(
  (select count(*)::int from public.notifications where read_at is null),
  0,
  'okunmamış kalmadı'
);
select throws_ok(
  $$update public.notifications set payload = '{}'$$,
  '42501', null,
  'bildirim içeriği değiştirilemez'
);

-- Tercih: mesaj bildirimleri kapalı.
select public.set_notification_prefs(true, false, true, true);
select results_eq(
  $$select notify_requests, notify_messages, notify_matches, notify_coach from public.profile_private$$,
  $$values (true, false, true, true)$$,
  'tercihler kaydedilir, yalnızca kendi satırı okunur'
);

reset role;
update public.notifications set pushed_at = now() - interval '10 minutes';
set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000006b1", "role": "authenticated"}';
insert into public.messages (conversation_id, body)
values ((select id from ids where name = 'sohbet'), 'Görüşürüz.');
reset role;
select is(
  (select push_status::text || ':' || (read_at is null)::text from public.notifications
   where user_id = '00000000-0000-0000-0000-0000000006a1' and kind = 'message'),
  'skipped:true',
  'mesaj tercihi kapalıyken push gitmez, merkezde okunmamış görünür'
);

-- Maçlar -------------------------------------------------------------------------------

insert into public.matches (id, type, player_a, player_b, scheduled_at, status, created_at)
values
  ('00000000-0000-0000-0000-00000000b001', 'singles', '00000000-0000-0000-0000-0000000006a1', '00000000-0000-0000-0000-0000000006c1', now() - interval '2 hours', 'awaiting_result', now() - interval '2 days'),
  ('00000000-0000-0000-0000-00000000b002', 'singles', '00000000-0000-0000-0000-0000000006a1', '00000000-0000-0000-0000-0000000006c1', now() + interval '90 minutes', 'scheduled', now() - interval '1 day'),
  ('00000000-0000-0000-0000-00000000b003', 'singles', '00000000-0000-0000-0000-0000000006a1', '00000000-0000-0000-0000-0000000006c1', now() + interval '60 minutes', 'scheduled', now() - interval '30 minutes'),
  ('00000000-0000-0000-0000-00000000b004', 'singles', '00000000-0000-0000-0000-0000000006a1', '00000000-0000-0000-0000-0000000006c1', now() + interval '5 hours', 'scheduled', now() - interval '1 day');
delete from public.notifications;

set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000006c1", "role": "authenticated"}';
select public.submit_match_result('00000000-0000-0000-0000-00000000b001', '[{"a":6,"b":4},{"a":6,"b":3}]');
select public.submit_match_result('00000000-0000-0000-0000-00000000b001', '[{"a":6,"b":4},{"a":6,"b":2}]');
reset role;
select is(
  (select count(*)::int || ':' || min(payload ->> 'name') from public.notifications
   where user_id = '00000000-0000-0000-0000-0000000006a1' and kind = 'result_pending'),
  '1:Cansu Test',
  'skor girilince rakip onay bildirimi alır; düzeltme ikinci bildirim üretmez'
);

set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000006a1", "role": "authenticated"}';
select public.respond_to_match_result('00000000-0000-0000-0000-00000000b001', 'dispute', 'Skor 6-4 7-5 idi');
reset role;
select is(
  pg_temp.kinds('00000000-0000-0000-0000-0000000006c1'),
  'result_disputed:skipped',
  'itiraz edilince sonucu giren bildirim alır'
);

select public.process_notifications();
select results_eq(
  $$select user_id, payload ->> 'match_id' from public.notifications
    where kind = 'match_reminder' order by user_id$$,
  $$values ('00000000-0000-0000-0000-0000000006a1'::uuid, '00000000-0000-0000-0000-00000000b002'::text),
           ('00000000-0000-0000-0000-0000000006c1'::uuid, '00000000-0000-0000-0000-00000000b002'::text)$$,
  'maçtan 2 saat önce iki oyuncuya hatırlatma; az önce kurulan ve uzak maç için yok'
);
select public.process_notifications();
select is(
  (select count(*)::int from public.notifications where kind = 'match_reminder'),
  2,
  'hatırlatma bir kez gider'
);

-- Hoca ----------------------------------------------------------------------------------

insert into public.coach_profiles (user_id, headline, description, price_min, price_max, districts)
values ('00000000-0000-0000-0000-0000000006d1', 'Yetişkinlere tenis dersi',
        repeat('Açıklama ', 6), 800, 1200, array['Kadıköy']);

set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000006b1", "role": "authenticated"}';
insert into ids select 'hoca-sohbet', public.start_coach_conversation('00000000-0000-0000-0000-0000000006d1', true);
reset role;
select results_eq(
  $$select kind::text, push_status::text, payload ->> 'name', (payload ->> 'trial')::boolean
    from public.notifications where user_id = '00000000-0000-0000-0000-0000000006d1'$$,
  $$values ('coach_conversation'::text, 'pending'::text, 'Burak Test'::text, true)$$,
  'deneme dersi isteği hocaya bildirim olur'
);

set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000006d1", "role": "authenticated"}';
select public.request_coach_verification();
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000006e1", "role": "authenticated"}';
select public.review_coach_verification('00000000-0000-0000-0000-0000000006d1', true, null);
reset role;
select is(
  (select payload ->> 'status' from public.notifications
   where user_id = '00000000-0000-0000-0000-0000000006d1' and kind = 'coach_verification'),
  'verified',
  'doğrulama sonucu hocaya bildirilir'
);

-- Hoca tercihini kapatınca hoca bildirimi push olmaz.
set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000006d1", "role": "authenticated"}';
select public.set_notification_prefs(true, true, true, false);
reset role;
select is(public.wants_push('00000000-0000-0000-0000-0000000006d1', 'coach_conversation'), false, 'hoca kategorisi kapalı');
select is(public.wants_push('00000000-0000-0000-0000-0000000006d1', 'message'), true, 'diğer kategoriler açık');
select is(public.wants_push('00000000-0000-0000-0000-0000000006c1', 'match_reminder'), true, 'ayarı olmayan kullanıcıda hepsi açık');

-- Zamanlanmış iş: temizlik ve takılan push'lar -----------------------------------------------

insert into public.notifications (user_id, kind, created_at, push_status)
values
  ('00000000-0000-0000-0000-0000000006a1', 'request_received', now() - interval '61 days', 'sent'),
  ('00000000-0000-0000-0000-0000000006a1', 'request_received', now() - interval '59 days', 'sent'),
  ('00000000-0000-0000-0000-0000000006a1', 'request_accepted', now() - interval '2 hours', 'pending');
select public.process_notifications();
select is(
  (select count(*)::int from public.notifications
   where user_id = '00000000-0000-0000-0000-0000000006a1' and kind = 'request_received'),
  1,
  '60 günden eski bildirim silinir'
);
select is(
  (select push_status::text from public.notifications
   where user_id = '00000000-0000-0000-0000-0000000006a1' and kind = 'request_accepted'),
  'skipped',
  'bir saattir gidemeyen push bırakılır'
);

-- Hesap silinince bildirimleri ve adresleri gider.
delete from public.profiles where id = '00000000-0000-0000-0000-0000000006a1';
select is(
  (select count(*)::int from public.notifications where user_id = '00000000-0000-0000-0000-0000000006a1')
  + (select count(*)::int from public.push_tokens where user_id = '00000000-0000-0000-0000-0000000006a1'),
  0,
  'profil silinince bildirimler ve push adresleri silinir'
);

select * from finish();
rollback;
