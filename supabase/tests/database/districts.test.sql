-- Şehir ve ilçe listesi: içerik ve erişim kuralları.
begin;

create extension if not exists pgtap with schema extensions;

select plan(8);

select ok(
  (select relrowsecurity from pg_class where oid = 'public.districts'::regclass),
  'districts tablosunda RLS açık'
);
select results_eq(
  'select city, count(*)::int from public.districts group by city order by count(*) desc',
  $$values ('İstanbul', 39), ('İzmir', 30), ('Ankara', 25), ('Antalya', 19), ('Bursa', 17)$$,
  'beş şehrin ilçe sayıları doğru'
);

set local role anon;
select throws_ok(
  'select * from public.districts', '42501', null, 'anonim kullanıcı listeyi okuyamaz');
reset role;

set local role authenticated;
set local request.jwt.claims to
  '{"sub": "00000000-0000-0000-0000-00000000000a", "role": "authenticated"}';

select is(
  (select count(*)::int from public.districts), 130, 'oturum açan kullanıcı tüm listeyi okur');
select throws_ok(
  $$insert into public.districts (city, name) values ('Konya', 'Selçuklu')$$,
  '42501', null,
  'istemci şehir ekleyemez'
);
select throws_ok(
  $$update public.districts set name = 'X'$$, '42501', null, 'istemci listeyi değiştiremez');
select throws_ok(
  'delete from public.districts', '42501', null, 'istemci listeden silemez');
reset role;

select throws_ok(
  $$insert into public.districts (city, name) values ('Ankara', 'Çankaya')$$,
  '23505', null,
  'aynı ilçe iki kez eklenemez'
);

select * from finish();
rollback;
