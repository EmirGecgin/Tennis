-- Maç sonucu, Elo, güven puanı ve otomatik onay testleri (docs/plans/faz-4.md).
begin;

create extension if not exists pgtap with schema extensions;

select plan(66);

-- Kullanıcılar: A, B, C, E orta seviye (1200); D ileri (1400) ve 10 maçlık geçmişi var.
insert into auth.users (id, instance_id, aud, role, email)
select id::uuid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', email
from (values
  ('00000000-0000-0000-0000-0000000004a1', 'mt-a@test.local'),
  ('00000000-0000-0000-0000-0000000004b1', 'mt-b@test.local'),
  ('00000000-0000-0000-0000-0000000004c1', 'mt-c@test.local'),
  ('00000000-0000-0000-0000-0000000004d1', 'mt-d@test.local'),
  ('00000000-0000-0000-0000-0000000004e1', 'mt-e@test.local')
) as u (id, email);

insert into public.profiles (id, full_name, city, district, self_level, plays_singles)
values
  ('00000000-0000-0000-0000-0000000004a1', 'Ada Test', 'İstanbul', 'Kadıköy', 'intermediate', true),
  ('00000000-0000-0000-0000-0000000004b1', 'Barış Test', 'İstanbul', 'Beşiktaş', 'intermediate', true),
  ('00000000-0000-0000-0000-0000000004c1', 'Cem Test', 'İstanbul', 'Şişli', 'intermediate', true),
  ('00000000-0000-0000-0000-0000000004d1', 'Derya Test', 'İstanbul', 'Sarıyer', 'advanced', true),
  ('00000000-0000-0000-0000-0000000004e1', 'Ece Test', 'İstanbul', 'Üsküdar', 'intermediate', true);

-- Testler seed verisinden bağımsız olsun (işlem sonunda geri alınır).
delete from public.matches;
delete from public.match_requests;

-- Kısaltmalar: maç kimlikleri.
create temporary table ids (name text primary key, id uuid not null);
grant select, insert on ids to authenticated;

-- Geçmiş ve gelecek maçlar (doğrudan, sunucu olarak).
insert into public.matches (id, type, player_a, player_b, scheduled_at, status)
values
  ('00000000-0000-0000-0000-00000000a001', 'singles', '00000000-0000-0000-0000-0000000004a1', '00000000-0000-0000-0000-0000000004b1', now() - interval '2 hours', 'scheduled'),
  ('00000000-0000-0000-0000-00000000a002', 'singles', '00000000-0000-0000-0000-0000000004a1', '00000000-0000-0000-0000-0000000004b1', now() - interval '3 hours', 'awaiting_result'),
  ('00000000-0000-0000-0000-00000000a003', 'singles', '00000000-0000-0000-0000-0000000004a1', '00000000-0000-0000-0000-0000000004b1', now() - interval '4 hours', 'awaiting_result'),
  ('00000000-0000-0000-0000-00000000a004', 'singles', '00000000-0000-0000-0000-0000000004a1', '00000000-0000-0000-0000-0000000004b1', now() - interval '80 hours', 'awaiting_result'),
  ('00000000-0000-0000-0000-00000000a005', 'singles', '00000000-0000-0000-0000-0000000004a1', '00000000-0000-0000-0000-0000000004b1', now() + interval '3 hours', 'scheduled'),
  ('00000000-0000-0000-0000-00000000a010', 'doubles_fourth', '00000000-0000-0000-0000-0000000004a1', '00000000-0000-0000-0000-0000000004b1', now() - interval '5 hours', 'awaiting_result'),
  ('00000000-0000-0000-0000-00000000a011', 'singles', '00000000-0000-0000-0000-0000000004a1', '00000000-0000-0000-0000-0000000004b1', now() - interval '6 hours', 'awaiting_result'),
  ('00000000-0000-0000-0000-00000000a012', 'singles', '00000000-0000-0000-0000-0000000004e1', '00000000-0000-0000-0000-0000000004d1', now() - interval '6 hours', 'awaiting_result');

-- D'ye 10 onaylı maçlık geçmiş (K faktörü 24'e düşsün).
insert into public.matches (id, type, player_a, player_b, scheduled_at, status)
select ('00000000-0000-0000-0000-0000000d00' || lpad(g::text, 2, '0'))::uuid, 'singles',
  '00000000-0000-0000-0000-0000000004d1', null, now() - (g || ' days')::interval, 'completed'
from generate_series(1, 10) as g;
insert into public.elo_history (user_id, match_id, elo_before, elo_after)
select '00000000-0000-0000-0000-0000000004d1',
  ('00000000-0000-0000-0000-0000000d00' || lpad(g::text, 2, '0'))::uuid, 1400, 1400
from generate_series(1, 10) as g;

-- Yapı -------------------------------------------------------------------------

select ok(
  (select bool_and(relrowsecurity) from pg_class
   where oid in ('public.matches'::regclass, 'public.elo_history'::regclass)),
  'maç tablolarında RLS açık'
);
select is(
  (select count(*)::int from cron.job where jobname = 'process-matches'),
  1,
  'maçlar için zamanlanmış görev var'
);
select ok(
  exists (select 1 from pg_publication_tables
          where pubname = 'supabase_realtime' and tablename = 'matches'),
  'maçlar Realtime ile yayınlanıyor'
);

-- Skor doğrulama ------------------------------------------------------------------

select is(public.validate_match_score('[{"a":6,"b":4},{"a":7,"b":6,"tb":[7,5]}]'), 'a', '6-4 7-6(5): A kazanır');
select is(public.validate_match_score('[{"a":4,"b":6},{"a":6,"b":3},{"a":0,"b":1,"mtb":[8,10]}]'), 'b', 'maç tiebreak''i ile B kazanır');
select is(public.validate_match_score('[{"a":7,"b":6,"tb":[12,10]},{"a":6,"b":7,"tb":[5,7]},{"a":7,"b":5}]'), 'a', 'uzayan tiebreak ve 7-5 geçerli');
select is(public.validate_match_score('[{"a":6,"b":3},{"a":2,"b":1}]', true), null, 'yarım kalan maçta kazanan yok');
select is(public.validate_match_score(null, true), null, 'yarım kalan maçta skor boş olabilir');
select throws_ok($$select public.validate_match_score('[{"a":6,"b":5},{"a":6,"b":0}]')$$, '23514', null, '6-5 bitmiş set değil');
select throws_ok($$select public.validate_match_score('[{"a":7,"b":6},{"a":6,"b":0}]')$$, '23514', null, '7-6 setinde tiebreak skoru zorunlu');
select throws_ok($$select public.validate_match_score('[{"a":7,"b":6,"tb":[7,6]},{"a":6,"b":0}]')$$, '23514', null, 'tiebreak farkı en az 2');
select throws_ok($$select public.validate_match_score('[{"a":7,"b":6,"tb":[5,7]},{"a":6,"b":0}]')$$, '23514', null, 'tiebreak kazananı seti kazanmalı');
select throws_ok($$select public.validate_match_score('[{"a":6,"b":0},{"a":6,"b":0},{"a":6,"b":0}]')$$, '23514', null, 'maç bitince set eklenemez');
select throws_ok($$select public.validate_match_score('[{"a":6,"b":0},{"a":1,"b":0,"mtb":[10,8]}]')$$, '23514', null, 'maç tiebreak''i yalnızca 3. set');
select throws_ok($$select public.validate_match_score('[{"a":6,"b":4}]')$$, '23514', null, 'tek setle maç bitmez');
select throws_ok($$select public.validate_match_score('[{"a":6,"b":4},{"a":6,"b":2}]', true)$$, '23514', null, 'bitmiş maç yarım sayılamaz');

-- Teklif kabulü maç oluşturur (karar 1) ----------------------------------------

set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000004a1", "role": "authenticated"}';
insert into public.match_requests (to_user, type, proposed_times, city, court_id)
values ('00000000-0000-0000-0000-0000000004b1', 'singles', array[now() + interval '2 days'], 'İstanbul', null);

set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000004b1", "role": "authenticated"}';
select lives_ok(
  $$select public.respond_to_match_request(
      (select id from public.match_requests where from_user = '00000000-0000-0000-0000-0000000004a1'),
      'accept', now() + interval '2 days')$$,
  'B teklifi kabul eder'
);
select results_eq(
  $$select type::text, player_a::text, player_b::text, status::text, scheduled_at = now() + interval '2 days'
    from public.matches where request_id is not null$$,
  $$values ('singles', '00000000-0000-0000-0000-0000000004a1', '00000000-0000-0000-0000-0000000004b1', 'scheduled', true)$$,
  'kabulle maç oluştu: gönderen A, kabul eden B, seçilen saat'
);
insert into ids select 'accepted', id from public.matches where request_id is not null;

set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000004c1", "role": "authenticated"}';
select is((select count(*)::int from public.matches), 0, 'C başkalarının maçlarını görmez');
select throws_ok(
  $$select public.submit_match_result('00000000-0000-0000-0000-00000000a001', '[{"a":6,"b":0},{"a":6,"b":0}]')$$,
  'P0002', null,
  'C başkasının maçına skor giremez'
);

set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000004a1", "role": "authenticated"}';
select throws_ok(
  $$select public.submit_match_result((select id from ids where name = 'accepted'), '[{"a":6,"b":0},{"a":6,"b":0}]')$$,
  'P0001', null,
  'maç saatinden önce skor girilemez'
);
select throws_ok(
  $$update public.matches set status = 'completed' where id = '00000000-0000-0000-0000-00000000a001'$$,
  '42501', null,
  'oyuncu maç satırını doğrudan değiştiremez'
);
select lives_ok(
  $$select public.cancel_match((select id from ids where name = 'accepted'))$$,
  'A iki gün sonraki maçı iptal eder'
);
select results_eq(
  $$select m.status::text, m.cancelled_by::text, p.trust_score
    from public.matches m, public.profiles p
    where m.id = (select id from ids where name = 'accepted') and p.id = '00000000-0000-0000-0000-0000000004a1'$$,
  $$values ('cancelled', '00000000-0000-0000-0000-0000000004a1', 100)$$,
  'erken iptal: maç kapandı, güven puanı değişmedi'
);

-- Sonuç girme ve onay ----------------------------------------------------------

reset role;
update public.profiles set trust_score = 90 where id = '00000000-0000-0000-0000-0000000004a1';
set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000004a1", "role": "authenticated"}';

select throws_ok(
  $$select public.submit_match_result('00000000-0000-0000-0000-00000000a001', '[{"a":6,"b":5}]')$$,
  '23514', null,
  'geçersiz skor reddedilir'
);
select lives_ok(
  $$select public.submit_match_result('00000000-0000-0000-0000-00000000a001', '[{"a":6,"b":4},{"a":6,"b":3}]')$$,
  'A saati geçen maçın skorunu girer (zamanlanmış görevi beklemeden)'
);
select results_eq(
  $$select status::text, winner::text, submitted_by::text from public.matches
    where id = '00000000-0000-0000-0000-00000000a001'$$,
  $$values ('awaiting_result', '00000000-0000-0000-0000-0000000004a1', '00000000-0000-0000-0000-0000000004a1')$$,
  'sonuç onay bekliyor, kazananı sunucu hesapladı'
);
select lives_ok(
  $$select public.submit_match_result('00000000-0000-0000-0000-00000000a001', '[{"a":6,"b":4},{"a":6,"b":2}]')$$,
  'gönderen, yanıt gelmeden skoru düzeltebilir'
);
select throws_ok(
  $$select public.respond_to_match_result('00000000-0000-0000-0000-00000000a001', 'confirm')$$,
  '42501', null,
  'gönderen kendi sonucunu onaylayamaz'
);
select throws_ok(
  $$insert into public.elo_history (user_id, match_id, elo_before, elo_after)
    values ('00000000-0000-0000-0000-0000000004a1', '00000000-0000-0000-0000-00000000a001', 1200, 1600)$$,
  '42501', null,
  'istemci Elo geçmişi yazamaz'
);

set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000004b1", "role": "authenticated"}';
select throws_ok(
  $$select public.submit_match_result('00000000-0000-0000-0000-00000000a001', '[{"a":0,"b":6},{"a":0,"b":6}]')$$,
  'P0001', null,
  'karşı taraf ikinci bir skor giremez'
);
select lives_ok(
  $$select public.respond_to_match_result('00000000-0000-0000-0000-00000000a001', 'confirm')$$,
  'B sonucu onaylar'
);
select results_eq(
  $$select status::text, confirmed_by::text from public.matches where id = '00000000-0000-0000-0000-00000000a001'$$,
  $$values ('completed', '00000000-0000-0000-0000-0000000004b1')$$,
  'maç tamamlandı'
);
select throws_ok(
  $$select public.respond_to_match_result('00000000-0000-0000-0000-00000000a001', 'confirm')$$,
  'P0001', null,
  'aynı sonuç iki kez onaylanamaz'
);
select is(
  (select count(*)::int from public.elo_history),
  1,
  'B yalnızca kendi Elo geçmişini görür'
);

reset role;
select results_eq(
  $$select id::text, elo, trust_score from public.profiles
    where id in ('00000000-0000-0000-0000-0000000004a1', '00000000-0000-0000-0000-0000000004b1') order by id$$,
  $$values ('00000000-0000-0000-0000-0000000004a1', 1220, 92),
           ('00000000-0000-0000-0000-0000000004b1', 1180, 100)$$,
  'eşit Elo, K=40: kazanan +20, kaybeden −20; güven +2 (üst sınır 100)'
);
select results_eq(
  $$select user_id::text, elo_before, elo_after from public.elo_history
    where match_id = '00000000-0000-0000-0000-00000000a001' order by user_id$$,
  $$values ('00000000-0000-0000-0000-0000000004a1', 1200, 1220),
           ('00000000-0000-0000-0000-0000000004b1', 1200, 1180)$$,
  'Elo geçmişi yazıldı'
);

-- Seviye değişince Elo, ilk onaylı maçtan sonra sıfırlanmaz ----------------------

set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000004a1", "role": "authenticated"}';
update public.profiles set self_level = 'advanced' where id = '00000000-0000-0000-0000-0000000004a1';
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000004c1", "role": "authenticated"}';
update public.profiles set self_level = 'advanced' where id = '00000000-0000-0000-0000-0000000004c1';
reset role;
select results_eq(
  $$select id::text, elo from public.profiles
    where id in ('00000000-0000-0000-0000-0000000004a1', '00000000-0000-0000-0000-0000000004c1') order by id$$,
  $$values ('00000000-0000-0000-0000-0000000004a1', 1220),
           ('00000000-0000-0000-0000-0000000004c1', 1400)$$,
  'maçı olan A''nın Elo''su korunur; maçı olmayan C''ninki seviyeye göre değişir'
);

-- İtiraz -----------------------------------------------------------------------

set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000004a1", "role": "authenticated"}';
select public.submit_match_result('00000000-0000-0000-0000-00000000a002', '[{"a":6,"b":0},{"a":6,"b":0}]');

set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000004b1", "role": "authenticated"}';
select throws_ok(
  $$select public.respond_to_match_result('00000000-0000-0000-0000-00000000a002', 'dispute', '  ')$$,
  '23514', null,
  'itiraz nedeni zorunlu'
);
select lives_ok(
  $$select public.respond_to_match_result('00000000-0000-0000-0000-00000000a002', 'dispute', 'Skor 6-4 6-4 değildi')$$,
  'B sonuca itiraz eder'
);
reset role;
select results_eq(
  $$select m.status::text, m.dispute_reason,
      (select count(*)::int from public.elo_history h where h.match_id = m.id),
      (select elo from public.profiles where id = '00000000-0000-0000-0000-0000000004a1')
    from public.matches m where m.id = '00000000-0000-0000-0000-00000000a002'$$,
  $$values ('disputed', 'Skor 6-4 6-4 değildi', 0, 1220)$$,
  'itirazlı maç Elo''yu etkilemez'
);

-- Gelmeme (karar 6) --------------------------------------------------------------

update public.profiles set trust_score = 100 where id = '00000000-0000-0000-0000-0000000004b1';
set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000004a1", "role": "authenticated"}';
select lives_ok(
  $$select public.report_no_show('00000000-0000-0000-0000-00000000a003')$$,
  'A, B''nin gelmediğini bildirir'
);
select throws_ok(
  $$select public.report_no_show('00000000-0000-0000-0000-00000000a004')$$,
  'P0001', null,
  'gelmeme maçtan 72 saat sonra bildirilemez'
);
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000004b1", "role": "authenticated"}';
select throws_ok(
  $$select public.submit_match_result('00000000-0000-0000-0000-00000000a003', '[{"a":6,"b":0},{"a":6,"b":0}]')$$,
  'P0001', null,
  'gelmeme bildiriminden sonra skor girilemez'
);
select lives_ok(
  $$select public.respond_to_match_result('00000000-0000-0000-0000-00000000a003', 'confirm')$$,
  'B gelmediğini kabul eder'
);
reset role;
select results_eq(
  $$select m.status::text, m.no_show_user::text, p.trust_score
    from public.matches m, public.profiles p
    where m.id = '00000000-0000-0000-0000-00000000a003' and p.id = '00000000-0000-0000-0000-0000000004b1'$$,
  $$values ('no_show', '00000000-0000-0000-0000-0000000004b1', 85)$$,
  'gelmeyene −15 güven'
);

-- Geç iptal ----------------------------------------------------------------------

update public.profiles set trust_score = 100 where id = '00000000-0000-0000-0000-0000000004a1';
set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000004a1", "role": "authenticated"}';
select lives_ok(
  $$select public.cancel_match('00000000-0000-0000-0000-00000000a005')$$,
  'A, 3 saat kalan maçı iptal eder'
);
select throws_ok(
  $$select public.cancel_match('00000000-0000-0000-0000-00000000a001')$$,
  'P0001', null,
  'tamamlanan maç iptal edilemez'
);
reset role;
select is(
  (select trust_score from public.profiles where id = '00000000-0000-0000-0000-0000000004a1'),
  95,
  '12 saatten az kala iptal: −5 güven'
);

-- Çiftlere 4. kişi ve yarım kalan maç (karar 2, 3) ------------------------------

update public.profiles set trust_score = 50
where id in ('00000000-0000-0000-0000-0000000004a1', '00000000-0000-0000-0000-0000000004b1');
set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000004a1", "role": "authenticated"}';
select lives_ok(
  $$select public.submit_match_result('00000000-0000-0000-0000-00000000a010')$$,
  'çiftler maçında skor girmeden "oynadık" denebilir'
);
select lives_ok(
  $$select public.submit_match_result('00000000-0000-0000-0000-00000000a011', '[{"a":6,"b":3},{"a":2,"b":1}]', true)$$,
  'tekler maçı yarım kaldı olarak girilir'
);
select throws_ok(
  $$select public.submit_match_result('00000000-0000-0000-0000-00000000a002')$$,
  'P0001', null,
  'itirazlı maça yeniden skor girilemez'
);
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000004b1", "role": "authenticated"}';
select public.respond_to_match_result('00000000-0000-0000-0000-00000000a010', 'confirm');
select public.respond_to_match_result('00000000-0000-0000-0000-00000000a011', 'confirm');
reset role;
select results_eq(
  $$select id::text, status::text, winner is null,
      (select count(*)::int from public.elo_history h where h.match_id = m.id)
    from public.matches m
    where id in ('00000000-0000-0000-0000-00000000a010', '00000000-0000-0000-0000-00000000a011') order by id$$,
  $$values ('00000000-0000-0000-0000-00000000a010', 'completed', true, 0),
           ('00000000-0000-0000-0000-00000000a011', 'completed', true, 0)$$,
  'çiftler ve yarım kalan maç tamamlanır ama Elo''ya girmez'
);
select results_eq(
  $$select trust_score from public.profiles
    where id in ('00000000-0000-0000-0000-0000000004a1', '00000000-0000-0000-0000-0000000004b1') order by id$$,
  $$values (54), (54)$$,
  'her tamamlanan maç iki oyuncuya +2 güven'
);

-- K faktörü ve Elo farkı ---------------------------------------------------------

select is(public.elo_k_factor('00000000-0000-0000-0000-0000000004d1'), 24, '10 maçtan sonra K=24');
select is(public.elo_k_factor('00000000-0000-0000-0000-0000000004e1'), 40, 'ilk maçlarda K=40');

set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000004d1", "role": "authenticated"}';
select public.submit_match_result('00000000-0000-0000-0000-00000000a012', '[{"a":6,"b":4},{"a":6,"b":4}]');
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000004e1", "role": "authenticated"}';
select public.respond_to_match_result('00000000-0000-0000-0000-00000000a012', 'confirm');
reset role;
select results_eq(
  $$select id::text, elo from public.profiles
    where id in ('00000000-0000-0000-0000-0000000004d1', '00000000-0000-0000-0000-0000000004e1') order by id$$,
  $$values ('00000000-0000-0000-0000-0000000004d1', 1382),
           ('00000000-0000-0000-0000-0000000004e1', 1230)$$,
  '1200 (K=40), 1400''ü (K=24) yenince +30, rakip −18'
);

-- Zamanlanmış görev ----------------------------------------------------------------

insert into public.matches (id, type, player_a, player_b, scheduled_at, status, score, winner, submitted_by, submitted_at, no_show_user)
values
  -- 73 saattir yanıtsız sonuç: otomatik onay.
  ('00000000-0000-0000-0000-00000000a006', 'singles', '00000000-0000-0000-0000-0000000004a1', '00000000-0000-0000-0000-0000000004c1',
   now() - interval '80 hours', 'awaiting_result', '[{"a":6,"b":1},{"a":6,"b":1}]', '00000000-0000-0000-0000-0000000004a1',
   '00000000-0000-0000-0000-0000000004a1', now() - interval '73 hours', null),
  -- 73 saattir itirazsız gelmeme bildirimi.
  ('00000000-0000-0000-0000-00000000a007', 'singles', '00000000-0000-0000-0000-0000000004a1', '00000000-0000-0000-0000-0000000004c1',
   now() - interval '80 hours', 'awaiting_result', null, null,
   '00000000-0000-0000-0000-0000000004a1', now() - interval '73 hours', '00000000-0000-0000-0000-0000000004c1'),
  -- 8 gündür sonuç girilmemiş.
  ('00000000-0000-0000-0000-00000000a008', 'singles', '00000000-0000-0000-0000-0000000004a1', '00000000-0000-0000-0000-0000000004c1',
   now() - interval '8 days', 'scheduled', null, null, null, null, null),
  -- Saati yeni geçmiş.
  ('00000000-0000-0000-0000-00000000a009', 'singles', '00000000-0000-0000-0000-0000000004a1', '00000000-0000-0000-0000-0000000004c1',
   now() - interval '1 hour', 'scheduled', null, null, null, null, null),
  -- 1 gündür yanıtsız sonuç: henüz onaylanmaz.
  ('00000000-0000-0000-0000-00000000a013', 'singles', '00000000-0000-0000-0000-0000000004a1', '00000000-0000-0000-0000-0000000004c1',
   now() - interval '30 hours', 'awaiting_result', '[{"a":6,"b":1},{"a":6,"b":1}]', '00000000-0000-0000-0000-0000000004a1',
   '00000000-0000-0000-0000-0000000004a1', now() - interval '24 hours', null);
update public.profiles set trust_score = 50 where id = '00000000-0000-0000-0000-0000000004c1';

select lives_ok($$select public.process_matches()$$, 'zamanlanmış görev çalışır');
select results_eq(
  $$select id::text, status::text, confirmed_by is null from public.matches
    where id in ('00000000-0000-0000-0000-00000000a006', '00000000-0000-0000-0000-00000000a007',
                 '00000000-0000-0000-0000-00000000a008', '00000000-0000-0000-0000-00000000a009',
                 '00000000-0000-0000-0000-00000000a013')
    order by id$$,
  $$values ('00000000-0000-0000-0000-00000000a006', 'completed', true),
           ('00000000-0000-0000-0000-00000000a007', 'no_show', true),
           ('00000000-0000-0000-0000-00000000a008', 'cancelled', true),
           ('00000000-0000-0000-0000-00000000a009', 'awaiting_result', true),
           ('00000000-0000-0000-0000-00000000a013', 'awaiting_result', true)$$,
  '72 saatte otomatik onay ve gelmeme; 7 günde kapanış; saati geçen maç sonuç bekler'
);
select is(
  (select count(*)::int from public.elo_history where match_id = '00000000-0000-0000-0000-00000000a006'),
  2,
  'otomatik onay da Elo''yu günceller'
);
select is(
  (select trust_score from public.profiles where id = '00000000-0000-0000-0000-0000000004c1'),
  37,
  'C: otomatik onayla +2, kesinleşen gelmemeyle −15'
);

-- Profil özeti (karar 10) ----------------------------------------------------------

set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000004b1", "role": "authenticated"}';
select results_eq(
  $$select wins, losses, played from public.player_match_stats('00000000-0000-0000-0000-0000000004a1')$$,
  $$values (2, 0, 4)$$,
  'A: 2 tekler galibiyeti, 0 mağlubiyet, 4 tamamlanan maç (çiftler ve yarım kalan dahil)'
);
select results_eq(
  $$select opponent_id::text, score, won from public.player_recent_matches('00000000-0000-0000-0000-0000000004b1')
    where match_id = '00000000-0000-0000-0000-00000000a001'$$,
  $$values ('00000000-0000-0000-0000-0000000004a1', '[{"a":4,"b":6},{"a":2,"b":6}]'::jsonb, false)$$,
  'son maçlarda skor oyuncunun tarafından gösterilir'
);
select is(
  (select count(*)::int from public.player_recent_matches('00000000-0000-0000-0000-0000000004a1', 100)),
  4,
  'son maçlar listesi tamamlananları verir'
);

set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000004e1", "role": "authenticated"}';
insert into public.blocks (blocked_id) values ('00000000-0000-0000-0000-0000000004a1');
select results_eq(
  $$select played from public.player_match_stats('00000000-0000-0000-0000-0000000004a1')$$,
  $$values (0)$$,
  'engellenen kişinin maç özeti görünmez'
);
select is(
  (select count(*)::int from public.player_recent_matches('00000000-0000-0000-0000-0000000004a1')),
  0,
  'engellenen kişinin son maçları görünmez'
);

select * from finish();
rollback;
