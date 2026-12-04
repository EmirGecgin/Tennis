-- Moderasyon, admin işlemleri, geri bildirim, uygulama ayarları ve davet kodu testleri
-- (docs/plans/faz-6.md, adım 4).
begin;

create extension if not exists pgtap with schema extensions;

select plan(76);

-- A ve B oyuncu, S askıya alınacak oyuncu, H hoca, Y admin.
insert into auth.users (id, instance_id, aud, role, email)
select id::uuid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', email
from (values
  ('00000000-0000-0000-0000-0000000007a1', 'md-a@test.local'),
  ('00000000-0000-0000-0000-0000000007b1', 'md-b@test.local'),
  ('00000000-0000-0000-0000-0000000007c1', 'md-s@test.local'),
  ('00000000-0000-0000-0000-0000000007d1', 'md-h@test.local'),
  ('00000000-0000-0000-0000-0000000007e1', 'md-y@test.local')
) as u (id, email);

insert into public.profiles (id, full_name, city, district, self_level, plays_singles, role)
values
  ('00000000-0000-0000-0000-0000000007a1', 'Arda Moderasyon', 'İstanbul', 'Kadıköy', 'intermediate', true, 'player'),
  ('00000000-0000-0000-0000-0000000007b1', 'Berk Moderasyon', 'İstanbul', 'Kadıköy', 'intermediate', true, 'player'),
  ('00000000-0000-0000-0000-0000000007c1', 'Selin Moderasyon', 'İstanbul', 'Şişli', 'intermediate', true, 'player'),
  ('00000000-0000-0000-0000-0000000007d1', 'Hande Hoca', 'İstanbul', 'Kadıköy', 'pro', true, 'coach'),
  ('00000000-0000-0000-0000-0000000007e1', 'Yiğit Admin', 'İstanbul', 'Şişli', 'advanced', true, 'admin');

insert into public.coach_profiles (user_id, headline, description, price_min, price_max, districts)
values (
  '00000000-0000-0000-0000-0000000007d1', 'Kadıköy''de tenis dersi',
  'Her seviyeye birebir ders veriyorum, raket ve top benden, kortu birlikte seçeriz.',
  1000, 1500, '{Kadıköy}'
);

-- S'nin A'ya yazdığı mesaj (şikâyet edilecek).
insert into public.conversations (id) values ('00000000-0000-4000-8000-0000000007f1');
insert into public.conversation_members (conversation_id, user_id) values
  ('00000000-0000-4000-8000-0000000007f1', '00000000-0000-0000-0000-0000000007a1'),
  ('00000000-0000-4000-8000-0000000007f1', '00000000-0000-0000-0000-0000000007c1');
insert into public.messages (id, conversation_id, sender_id, body) values
  ('00000000-0000-4000-8000-0000000007f2', '00000000-0000-4000-8000-0000000007f1',
   '00000000-0000-0000-0000-0000000007c1', 'Kaba bir mesaj');

insert into public.reviews (id, coach_id, author_id, rating, comment) values
  ('00000000-0000-4000-8000-0000000007f3', '00000000-0000-0000-0000-0000000007d1',
   '00000000-0000-0000-0000-0000000007a1', 1, 'Hiç gelmedi');

insert into public.reports (id, reporter_id, target_type, target_id, reason, details) values
  ('00000000-0000-4000-8000-0000000007e1', '00000000-0000-0000-0000-0000000007a1',
   'message', '00000000-0000-4000-8000-0000000007f2', 'harassment', null),
  ('00000000-0000-4000-8000-0000000007e2', '00000000-0000-0000-0000-0000000007b1',
   'message', '00000000-0000-4000-8000-0000000007f2', 'spam', null),
  ('00000000-0000-4000-8000-0000000007e3', '00000000-0000-0000-0000-0000000007d1',
   'review', '00000000-0000-4000-8000-0000000007f3', 'other', 'Öğrencim değildi'),
  ('00000000-0000-4000-8000-0000000007e4', '00000000-0000-0000-0000-0000000007a1',
   'coach', '00000000-0000-0000-0000-0000000007d1', 'fake_profile', null);

-- S'nin bekleyen teklifi ve yaklaşan maçı (askıda kapanmalı).
insert into public.match_requests (id, from_user, to_user, type, proposed_times, city) values
  ('00000000-0000-4000-8000-0000000007c2', '00000000-0000-0000-0000-0000000007c1',
   '00000000-0000-0000-0000-0000000007b1', 'singles', array[now() + interval '2 days'], 'İstanbul');
insert into public.matches (id, type, player_a, player_b, scheduled_at) values
  ('00000000-0000-4000-8000-0000000007c3', 'singles', '00000000-0000-0000-0000-0000000007c1',
   '00000000-0000-0000-0000-0000000007b1', now() + interval '3 days');

-- İtirazlı iki maç: M1 (A 6-3 6-4 kazandı) onaylanacak, M2 iptal edilecek.
insert into public.matches (
  id, type, player_a, player_b, scheduled_at, status, score, winner, submitted_by, submitted_at,
  dispute_reason
) values
  ('00000000-0000-4000-8000-0000000007d2', 'singles', '00000000-0000-0000-0000-0000000007a1',
   '00000000-0000-0000-0000-0000000007b1', now() - interval '2 days', 'disputed',
   '[{"a":6,"b":3},{"a":6,"b":4}]', '00000000-0000-0000-0000-0000000007a1',
   '00000000-0000-0000-0000-0000000007a1', now() - interval '1 day', 'Skor yanlış'),
  ('00000000-0000-4000-8000-0000000007d3', 'singles', '00000000-0000-0000-0000-0000000007a1',
   '00000000-0000-0000-0000-0000000007b1', now() - interval '3 days', 'disputed',
   '[{"a":6,"b":0},{"a":6,"b":0}]', '00000000-0000-0000-0000-0000000007a1',
   '00000000-0000-0000-0000-0000000007a1', now() - interval '2 days', 'Böyle bir maç olmadı');

-- M2'nin Elo'su işlenmiş gibi (ör. eski bir veri): A +20, B −20.
insert into public.elo_history (user_id, match_id, elo_before, elo_after) values
  ('00000000-0000-0000-0000-0000000007a1', '00000000-0000-4000-8000-0000000007d3', 1200, 1220),
  ('00000000-0000-0000-0000-0000000007b1', '00000000-0000-4000-8000-0000000007d3', 1200, 1180);
update public.profiles set elo = 1220 where id = '00000000-0000-0000-0000-0000000007a1';
update public.profiles set elo = 1180 where id = '00000000-0000-0000-0000-0000000007b1';

insert into public.courts (id, name, city, district, lat, lng, surfaces, has_outdoor, submitted_by)
values ('00000000-0000-4000-8000-0000000007b2', 'Moderasyon Önerisi', 'İstanbul', 'Kadıköy',
        40.99, 29.03, '{hard}', true, '00000000-0000-0000-0000-0000000007a1');

-- Yapı -------------------------------------------------------------------------

select has_column('public', 'profiles', 'suspended_until', 'profillerde askı bitişi var');
select ok(
  (select relrowsecurity from pg_class where oid = 'public.feedback'::regclass),
  'feedback tablosunda RLS açık'
);
select ok(
  (select relrowsecurity from pg_class where oid = 'public.app_config'::regclass),
  'app_config tablosunda RLS açık'
);
select is(
  (select char_length(invite_code) from public.profile_private
   where user_id = '00000000-0000-0000-0000-0000000007a1'),
  6,
  'profil oluşunca 6 karakterlik davet kodu üretilir'
);
select is(
  (select count(*)::integer from public.profiles p
   left join public.profile_private pp on pp.user_id = p.id
   where pp.invite_code is null),
  0,
  'her profilin davet kodu var'
);

-- Admin olmayan admin fonksiyonlarını çağıramaz ----------------------------------

set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000007a1", "role": "authenticated"}';

select throws_ok('select * from public.admin_counts()', '42501', null, 'oyuncu admin özetini göremez');
select throws_ok($$select * from public.admin_reports('open')$$, '42501', null, 'oyuncu şikâyetleri listeleyemez');
select throws_ok(
  $$select public.admin_resolve_report('00000000-0000-4000-8000-0000000007e1', 'dismiss')$$,
  '42501', null, 'oyuncu şikâyet kapatamaz'
);
select throws_ok(
  $$select public.admin_suspend_user('00000000-0000-0000-0000-0000000007c1', now() + interval '1 day', 'Deneme')$$,
  '42501', null, 'oyuncu kimseyi askıya alamaz'
);
select throws_ok($$select * from public.admin_users('Mod')$$, '42501', null, 'oyuncu kullanıcı arayamaz');
select throws_ok(
  $$select public.admin_resolve_dispute('00000000-0000-4000-8000-0000000007d2', 'void')$$,
  '42501', null, 'oyuncu itirazı çözemez'
);
select throws_ok(
  $$select public.admin_review_court('00000000-0000-4000-8000-0000000007b2', true)$$,
  '42501', null, 'oyuncu kort önerisini onaylayamaz'
);
select throws_ok(
  $$update public.profiles set suspended_until = null where id = '00000000-0000-0000-0000-0000000007a1'$$,
  '42501', null, 'askı alanını istemci yazamaz'
);

-- Şikâyetler -------------------------------------------------------------------

set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000007e1", "role": "authenticated"}';

select ok(
  (select open_reports >= 4 from public.admin_counts()),
  'admin özetinde açık şikâyetler sayılır'
);
select is(
  (select target_text || ' / ' || target_user_name || ' / ' || target_open_reports
   from public.admin_reports('open') where report_id = '00000000-0000-4000-8000-0000000007e1'),
  'Kaba bir mesaj / Selin Moderasyon / 2',
  'admin şikâyet edilen mesajı, yazanı ve aynı hedefin şikâyet sayısını görür'
);
select is(
  (select reporter_name from public.admin_reports('open')
   where report_id = '00000000-0000-4000-8000-0000000007e3'),
  'Hande Hoca',
  'admin şikâyet edeni görür'
);
select lives_ok(
  $$select public.admin_resolve_report('00000000-0000-4000-8000-0000000007e1', 'remove', 'Taciz')$$,
  'admin mesajı kaldırır'
);
select is_empty(
  $$select 1 from public.messages where id = '00000000-0000-4000-8000-0000000007f2'$$,
  'kaldırılan mesaj silinir'
);
select is(
  (select string_agg(status::text, ',' order by id) from public.reports
   where target_id = '00000000-0000-4000-8000-0000000007f2'),
  'actioned,actioned',
  'aynı mesajın bütün açık şikâyetleri birlikte kapanır'
);
select is(
  (select target_text || ' / ' || target_removed::text || ' / ' || resolution_note
   from public.admin_reports('actioned') where report_id = '00000000-0000-4000-8000-0000000007e2'),
  'Kaba bir mesaj / true / Taciz',
  'kaldırılan mesajın kopyası şikâyette kanıt olarak kalır'
);
select throws_ok(
  $$select public.admin_resolve_report('00000000-0000-4000-8000-0000000007e1', 'dismiss')$$,
  'P0001', null, 'kapanmış şikâyet yeniden kapatılamaz'
);
select throws_ok(
  $$select public.admin_resolve_report('00000000-0000-4000-8000-0000000007e3', 'sil')$$,
  '22023', null, 'bilinmeyen işlem reddedilir'
);
select lives_ok(
  $$select public.admin_resolve_report('00000000-0000-4000-8000-0000000007e3', 'dismiss')$$,
  'admin yorum şikâyetini reddeder'
);
select isnt_empty(
  $$select 1 from public.reviews where id = '00000000-0000-4000-8000-0000000007f3'$$,
  'reddedilen şikâyette yorum kalır'
);
select lives_ok(
  $$select public.admin_resolve_report('00000000-0000-4000-8000-0000000007e4', 'remove')$$,
  'admin hoca ilanını kaldırır'
);
select ok(
  (select admin_hidden_at is not null from public.coach_profiles
   where user_id = '00000000-0000-0000-0000-0000000007d1'),
  'kaldırılan ilan işaretlenir'
);

set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000007a1", "role": "authenticated"}';
select is_empty(
  $$select 1 from public.coach_profiles where user_id = '00000000-0000-0000-0000-0000000007d1'$$,
  'kaldırılan ilan listede görünmez'
);
select throws_ok(
  $$select public.start_coach_conversation('00000000-0000-0000-0000-0000000007d1')$$,
  'P0002', null, 'kaldırılan hocaya sohbet açılmaz'
);

set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000007d1", "role": "authenticated"}';
select isnt_empty(
  $$select 1 from public.coach_profiles where user_id = '00000000-0000-0000-0000-0000000007d1'$$,
  'hoca kendi kaldırılan ilanını görür'
);
select throws_ok(
  $$update public.coach_profiles set admin_hidden_at = null where user_id = '00000000-0000-0000-0000-0000000007d1'$$,
  '42501', null, 'hoca kaldırma işaretini silemez'
);

set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000007e1", "role": "authenticated"}';
select lives_ok(
  $$select public.admin_set_coach_hidden('00000000-0000-0000-0000-0000000007d1', false)$$,
  'admin ilanı geri açar'
);

set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000007a1", "role": "authenticated"}';
select isnt_empty(
  $$select 1 from public.coach_profiles where user_id = '00000000-0000-0000-0000-0000000007d1'$$,
  'geri açılan ilan yine görünür'
);

-- Askıya alma ------------------------------------------------------------------

set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000007e1", "role": "authenticated"}';

select throws_ok(
  $$select public.admin_suspend_user('00000000-0000-0000-0000-0000000007e1', now() + interval '1 day', 'Kendim')$$,
  '23514', null, 'admin kendini askıya alamaz'
);
select throws_ok(
  $$select public.admin_suspend_user('00000000-0000-0000-0000-0000000007c1', now() - interval '1 day', 'Geçmiş')$$,
  '23514', null, 'geçmiş tarihli askı olmaz'
);
select throws_ok(
  $$select public.admin_suspend_user('00000000-0000-0000-0000-0000000007c1', now() + interval '1 day', ' ')$$,
  '23514', null, 'nedensiz askı olmaz'
);
select lives_ok(
  $$select public.admin_suspend_user('00000000-0000-0000-0000-0000000007c1', now() + interval '7 days', 'Mesajda taciz')$$,
  'admin kullanıcıyı 7 gün askıya alır'
);
-- Teklif ve maç RLS'de yalnızca taraflarına görünür; sunucu gözüyle bakılır.
reset role;
select is(
  (select status::text from public.match_requests where id = '00000000-0000-4000-8000-0000000007c2'),
  'cancelled',
  'askıdakinin bekleyen teklifi kapanır'
);
select is(
  (select status::text from public.matches where id = '00000000-0000-4000-8000-0000000007c3'),
  'cancelled',
  'askıdakinin yaklaşan maçı iptal olur'
);
set local role authenticated;
select is(
  (select suspension_reason from public.admin_users('Selin') where user_id = '00000000-0000-0000-0000-0000000007c1'),
  'Mesajda taciz',
  'admin aramada askı nedenini görür'
);

set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000007c1", "role": "authenticated"}';

select ok(not public.is_active_user(), 'askıdaki kullanıcı aktif değil');
select is(
  (select reason from public.my_suspension()),
  'Mesajda taciz',
  'askıdaki kişi kendi askı nedenini görür'
);
select throws_ok(
  $$insert into public.messages (conversation_id, body)
    values ('00000000-0000-4000-8000-0000000007f1', 'Yine yazıyorum')$$,
  '42501', null, 'askıdaki kullanıcı mesaj yazamaz'
);
select throws_ok(
  $$insert into public.match_requests (to_user, type, proposed_times, city)
    values ('00000000-0000-0000-0000-0000000007a1', 'singles', array[now() + interval '1 day'], 'İstanbul')$$,
  '42501', null, 'askıdaki kullanıcı teklif gönderemez'
);
select throws_ok(
  $$insert into public.reports (target_type, target_id, reason)
    values ('user', '00000000-0000-0000-0000-0000000007a1', 'spam')$$,
  '42501', null, 'askıdaki kullanıcı şikâyet gönderemez'
);
select throws_ok(
  $$update public.profiles set full_name = 'Yeni Ad' where id = '00000000-0000-0000-0000-0000000007c1'$$,
  '42501', null, 'askıdaki kullanıcı profilini düzenleyemez'
);
select lives_ok(
  $$insert into public.feedback (body, platform) values ('Askıya itiraz ediyorum', 'ios')$$,
  'askıdaki kullanıcı geri bildirim yazabilir'
);
select lives_ok('select public.touch_last_active()', 'askıdaki kullanıcının son aktifliği yazılır');

set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000007a1", "role": "authenticated"}';
select is_empty(
  $$select 1 from public.profiles where id = '00000000-0000-0000-0000-0000000007c1'$$,
  'askıdakinin profili başkalarına görünmez'
);
select is(public.my_suspension()::text, null, 'aktif kullanıcının askı kaydı yok');

set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000007e1", "role": "authenticated"}';
select isnt_empty(
  $$select 1 from public.profiles where id = '00000000-0000-0000-0000-0000000007c1'$$,
  'admin askıdakinin profilini görür'
);
select lives_ok(
  $$select public.admin_unsuspend_user('00000000-0000-0000-0000-0000000007c1')$$,
  'admin askıyı kaldırır'
);

set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000007c1", "role": "authenticated"}';
select ok(public.is_active_user(), 'askısı kalkan kullanıcı yine aktif');

-- Süresi biten askı zamanlanmış görevle temizlenir.
reset role;
update public.profiles set suspended_until = now() - interval '1 minute'
where id = '00000000-0000-0000-0000-0000000007c1';
update public.profile_private set suspension_reason = 'Eski askı'
where user_id = '00000000-0000-0000-0000-0000000007c1';
select ok(public.clear_expired_suspensions() >= 1, 'süresi biten askı temizlenir');
select is(
  (select coalesce(p.suspended_until::text, 'boş') || ' / ' || coalesce(pp.suspension_reason, 'boş')
   from public.profiles p join public.profile_private pp on pp.user_id = p.id
   where p.id = '00000000-0000-0000-0000-0000000007c1'),
  'boş / boş',
  'askı bitişi ve nedeni silinir'
);

-- Kort önerisi ve itirazlı maç -----------------------------------------------------

set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000007e1", "role": "authenticated"}';

select is(
  (select submitter_name from public.admin_pending_courts()
   where court_id = '00000000-0000-4000-8000-0000000007b2'),
  'Arda Moderasyon',
  'admin bekleyen kort önerisini öneren adıyla görür'
);
select lives_ok(
  $$select public.admin_review_court('00000000-0000-4000-8000-0000000007b2', true)$$,
  'admin kort önerisini onaylar'
);
select throws_ok(
  $$select public.admin_review_court('00000000-0000-4000-8000-0000000007b2', false)$$,
  'P0002', null, 'onaylanmış kort yeniden incelenemez'
);

select is(
  (select count(*)::integer from public.admin_disputed_matches()
   where match_id in ('00000000-0000-4000-8000-0000000007d2', '00000000-0000-4000-8000-0000000007d3')),
  2,
  'admin itirazlı maçları görür'
);
select lives_ok(
  $$select public.admin_resolve_dispute('00000000-0000-4000-8000-0000000007d2', 'confirm')$$,
  'admin sonucu geçerli sayar'
);
reset role;
select is(
  (select status::text || ' / ' || (select count(*) from public.elo_history h where h.match_id = m.id)
   from public.matches m where m.id = '00000000-0000-4000-8000-0000000007d2'),
  'completed / 2',
  'geçerli sayılan maç tamamlanır ve Elo işlenir'
);

create temporary table elo_before as
select id, elo from public.profiles
where id in ('00000000-0000-0000-0000-0000000007a1', '00000000-0000-0000-0000-0000000007b1');
grant select on elo_before to authenticated;
set local role authenticated;

select lives_ok(
  $$select public.admin_resolve_dispute('00000000-0000-4000-8000-0000000007d3', 'void')$$,
  'admin maçı iptal eder'
);
select is(
  (select string_agg((p.elo - b.elo)::text, ',' order by p.id)
   from public.profiles p join elo_before b on b.id = p.id),
  '-20,20',
  'iptal edilen maçın Elo değişimi geri alınır'
);
reset role;
select is(
  (select status::text || ' / ' || (select count(*) from public.elo_history h where h.match_id = m.id)
   from public.matches m where m.id = '00000000-0000-4000-8000-0000000007d3'),
  'cancelled / 0',
  'iptal edilen maç kapanır, Elo geçmişi silinir'
);
set local role authenticated;
select throws_ok(
  $$select public.admin_resolve_dispute('00000000-0000-4000-8000-0000000007d3', 'confirm')$$,
  'P0001', null, 'itirazlı olmayan maç çözülemez'
);

-- Geri bildirim ----------------------------------------------------------------------

set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000007b1", "role": "authenticated"}';

select throws_ok(
  $$insert into public.feedback (body) values ('kısa')$$,
  '23514', null, 'çok kısa geri bildirim reddedilir'
);
select lives_ok(
  $$insert into public.feedback (body, app_version, platform)
    select 'Harita çok güzel olmuş ' || g, '0.1.0', 'android' from generate_series(1, 5) as g$$,
  'oyuncu geri bildirim gönderir'
);
select throws_ok(
  $$insert into public.feedback (body) values ('Altıncı geri bildirim')$$,
  'P0001', null, 'günde en fazla 5 geri bildirim'
);
select is_empty('select 1 from public.feedback', 'oyuncu geri bildirimleri okuyamaz');

set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000007e1", "role": "authenticated"}';
select is(
  (select count(*)::integer from public.admin_feedback()
   where user_id in ('00000000-0000-0000-0000-0000000007b1', '00000000-0000-0000-0000-0000000007c1')),
  6,
  'admin geri bildirimleri görür'
);

-- Uygulama ayarları -----------------------------------------------------------------

set local role anon;
select is(
  (select value #>> '{}' from public.app_config where key = 'min_supported_version'),
  '0.1.0',
  'giriş yapmamış kullanıcı en düşük sürümü okur'
);
set local role authenticated;
select throws_ok(
  $$update public.app_config set value = '"9.9.9"' where key = 'min_supported_version'$$,
  '42501', null, 'istemci uygulama ayarını değiştiremez'
);

-- Davet kodu ---------------------------------------------------------------------------

reset role;
create temporary table codes as
select user_id, invite_code from public.profile_private
where user_id = '00000000-0000-0000-0000-0000000007a1';
grant select on codes to authenticated;
update public.profiles set created_at = now() - interval '30 days'
where id = '00000000-0000-0000-0000-0000000007d1';
set local role authenticated;

set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000007b1", "role": "authenticated"}';
select throws_ok(
  $$select public.redeem_invite_code('ZZZZZZ')$$, 'P0002', null, 'olmayan kod reddedilir'
);
select lives_ok(
  $$select public.redeem_invite_code(lower(' ' || (select invite_code from codes) || ' '))$$,
  'yeni üye davet kodunu girer (büyük/küçük harf ve boşluk fark etmez)'
);
select throws_ok(
  $$select public.redeem_invite_code((select invite_code from codes))$$,
  'P0001', null, 'davet kodu bir kez girilir'
);

set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000007a1", "role": "authenticated"}';
select throws_ok(
  $$select public.redeem_invite_code((select invite_code from codes))$$,
  '23514', null, 'kendi kodunu giremez'
);
select is(
  (select invited_count from public.my_invite()),
  1,
  'davet eden getirdiği kişi sayısını görür'
);

set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000007d1", "role": "authenticated"}';
select throws_ok(
  $$select public.redeem_invite_code((select invite_code from codes))$$,
  'P0001', null, 'eski üye sonradan davet kodu giremez'
);

select * from finish();
rollback;
