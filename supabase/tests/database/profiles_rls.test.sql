-- profiles, profile_private ve avatars için RLS, yetki ve kural testleri: `npm run test:db`
begin;

create extension if not exists pgtap with schema extensions;

select plan(41);

-- İki test kullanıcısı (A ve B).
insert into auth.users (id, instance_id, aud, role, email)
values
  ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'a@test.local'),
  ('00000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'b@test.local');

insert into public.profiles (id, full_name, city, district, self_level, plays_singles)
values ('00000000-0000-0000-0000-00000000000b', 'Kerem Test', 'İstanbul', 'Beşiktaş', 'advanced', true);
-- Gizli satır profil oluşunca kendiliğinden açılır (davet kodu, Faz 6); test kodu sabitlenir.
update public.profile_private set invite_code = 'KEREM1'
where user_id = '00000000-0000-0000-0000-00000000000b';

select ok(
  (select relrowsecurity from pg_class where oid = 'public.profiles'::regclass),
  'profiles tablosunda RLS açık'
);
select is(
  (select elo from public.profiles where id = '00000000-0000-0000-0000-00000000000b'),
  1400,
  'ileri seviye 1400 Elo ile başlar'
);

-- Anonim kullanıcı.
set local role anon;
select throws_ok(
  'select * from public.profiles',
  '42501', null,
  'anonim kullanıcı profilleri okuyamaz'
);
reset role;

-- A kullanıcısı.
set local role authenticated;
set local request.jwt.claims to
  '{"sub": "00000000-0000-0000-0000-00000000000a", "role": "authenticated"}';

select throws_ok(
  $$insert into public.profiles (id, full_name, city, district, self_level, plays_singles)
    values ('00000000-0000-0000-0000-00000000000b', 'Sahte', 'İstanbul', 'Kadıköy', 'pro', true)$$,
  '42501', null,
  'başkasının kimliğiyle profil oluşturulamaz'
);
select throws_ok(
  $$insert into public.profiles (id, full_name, city, district, self_level, plays_singles, elo)
    values ('00000000-0000-0000-0000-00000000000a', 'Elif Test', 'İstanbul', 'Kadıköy', 'beginner', true, 3000)$$,
  '42501', null,
  'Elo istemciden belirlenemez'
);
select throws_ok(
  $$insert into public.profiles (id, full_name, city, district, self_level, plays_singles, role)
    values ('00000000-0000-0000-0000-00000000000a', 'Elif Test', 'İstanbul', 'Kadıköy', 'beginner', true, 'admin')$$,
  '42501', null,
  'admin rolüyle profil oluşturulamaz'
);
select lives_ok(
  $$insert into public.profiles (id, full_name, city, district, self_level, plays_singles, availability)
    values ('00000000-0000-0000-0000-00000000000a', 'Elif Test', 'İstanbul', 'Kadıköy', 'intermediate', true,
            '{"mon": ["evening"], "sat": ["morning", "afternoon"]}')$$,
  'kullanıcı kendi profilini oluşturur'
);
select results_eq(
  $$select elo, trust_score from public.profiles
    where id = '00000000-0000-0000-0000-00000000000a'$$,
  $$values (1200, 100)$$,
  'Elo ve güven puanı sunucudan gelir'
);
select results_eq(
  $$select full_name, self_level::text from public.profiles
    where id = '00000000-0000-0000-0000-00000000000b'$$,
  $$values ('Kerem Test', 'advanced')$$,
  'başkasının profil kartını okuyabilir'
);
select throws_ok(
  'select invite_code from public.profiles', '42703', null,
  'davet kodu artık profilde değil'
);
select is_empty(
  $$select 1 from public.profile_private where user_id <> '00000000-0000-0000-0000-00000000000a'$$,
  'başkasının gizli alanlarını göremez'
);
select throws_ok(
  $$insert into public.profile_private (user_id, invite_code)
    values ('00000000-0000-0000-0000-00000000000a', 'BENIM')$$,
  '42501', null,
  'gizli alanları istemci yazamaz'
);
select lives_ok('select public.touch_last_active()', 'son aktifliği işaretleyebilir');
select ok(
  (select last_active_at = date_trunc('day', now(), 'Europe/Istanbul')
   from public.profiles where id = '00000000-0000-0000-0000-00000000000a'),
  'son aktiflik gün başına yuvarlanır'
);
select throws_ok(
  'update public.profiles set last_active_at = now()', '42501', null,
  'son aktiflik doğrudan yazılamaz'
);
select lives_ok(
  $$update public.profiles set full_name = 'Ele Geçirildi'
    where id = '00000000-0000-0000-0000-00000000000b'$$,
  'başkasının satırını güncelleme sessizce hiçbir satıra dokunmaz'
);
select throws_ok(
  'update public.profiles set elo = 3000', '42501', null, 'Elo güncellenemez');
select throws_ok(
  'update public.profiles set trust_score = 100', '42501', null, 'güven puanı güncellenemez');
select throws_ok(
  'update public.profiles set is_supporter = true', '42501', null, 'destekçi rozeti alınamaz');
select throws_ok(
  $$update public.profiles set role = 'admin'$$, '42501', null, 'admin rolü alınamaz');
select throws_ok(
  $$update public.profiles set id = '00000000-0000-0000-0000-00000000000b'$$,
  '42501', null,
  'satır başka kullanıcıya devredilemez'
);
select throws_ok(
  'delete from public.profiles', '42501', null, 'profil doğrudan silinemez');
select lives_ok(
  $$update public.profiles set role = 'coach', self_level = 'pro'$$,
  'oyuncu/hoca rolü ve seviye değiştirilebilir'
);
select results_eq(
  $$select elo from public.profiles where id = '00000000-0000-0000-0000-00000000000a'$$,
  $$values (1600)$$,
  'seviye değişince Elo güncellenir'
);

-- Alan kuralları.
select throws_ok(
  $$update public.profiles set district = 'Çankaya'$$,
  '23503', null,
  'başka şehrin ilçesi reddedilir'
);
select throws_ok(
  $$update public.profiles set city = 'Konya', district = 'Selçuklu'$$,
  '23503', null,
  'desteklenmeyen şehir reddedilir'
);
select lives_ok(
  $$update public.profiles set city = 'Ankara', district = 'Çankaya'$$,
  'desteklenen başka bir şehre geçilebilir'
);
select throws_ok(
  $$update public.profiles set full_name = ' a '$$, '23514', null, 'tek harflik ad reddedilir');
select throws_ok(
  'update public.profiles set plays_singles = false, plays_doubles = false',
  '23514', null,
  'en az bir oyun tipi seçilmeli'
);
select throws_ok(
  $$update public.profiles set availability = '{"mon": ["night"]}'$$,
  '23514', null,
  'bilinmeyen saat dilimi reddedilir'
);
select throws_ok(
  $$update public.profiles set availability = '{"funday": ["morning"]}'$$,
  '23514', null,
  'bilinmeyen gün reddedilir'
);
select throws_ok(
  $$update public.profiles
    set avatar_url = '00000000-0000-0000-0000-00000000000b/foto.jpg'$$,
  '23514', null,
  'başkasının fotoğraf yolu yazılamaz'
);
select throws_ok(
  $$update public.profiles set avatar_url = 'https://example.com/izleyici.jpg'$$,
  '23514', null,
  'dış adres fotoğraf olarak yazılamaz'
);

-- Fotoğraf deposu.
select lives_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('avatars', '00000000-0000-0000-0000-00000000000a/foto.jpg')$$,
  'kendi klasörüne yükleyebilir'
);
select throws_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('avatars', '00000000-0000-0000-0000-00000000000b/foto.jpg')$$,
  '42501', null,
  'başkasının klasörüne yükleyemez'
);
select throws_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('avatars', '00000000-0000-0000-0000-00000000000a/alt/foto.jpg')$$,
  '42501', null,
  'iç içe klasöre yükleyemez'
);
select throws_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('avatars', '00000000-0000-0000-0000-00000000000a/belge.pdf')$$,
  '42501', null,
  'jpg dışı dosya adı kullanamaz'
);
reset role;

select is(
  (select full_name from public.profiles where id = '00000000-0000-0000-0000-00000000000b'),
  'Kerem Test',
  'başkasının profili değişmemiş'
);
select results_eq(
  $$select public from storage.buckets where id = 'avatars'$$,
  'values (true)',
  'avatars bucket herkese açık okunur'
);

delete from auth.users where id = '00000000-0000-0000-0000-00000000000a';
select is_empty(
  $$select 1 from public.profiles where id = '00000000-0000-0000-0000-00000000000a'$$,
  'hesap silinince profil de silinir'
);
delete from auth.users where id = '00000000-0000-0000-0000-00000000000b';
select is_empty(
  $$select 1 from public.profile_private where user_id = '00000000-0000-0000-0000-00000000000b'$$,
  'hesap silinince gizli alanlar da silinir'
);

select * from finish();
rollback;
