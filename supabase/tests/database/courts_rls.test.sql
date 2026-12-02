-- courts ve court-photos için RLS, yetki ve kural testleri: `npm run test:db`
begin;

create extension if not exists pgtap with schema extensions;

select plan(38);

-- Kullanıcılar: A ve B oyuncu, C admin.
insert into auth.users (id, instance_id, aud, role, email)
values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'courts-a@test.local'),
  ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'courts-b@test.local'),
  ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-000000000000',
   'authenticated', 'authenticated', 'courts-admin@test.local');

insert into public.profiles (id, full_name, city, district, self_level, plays_singles, role)
values
  ('00000000-0000-0000-0000-0000000000a1', 'Elif Test', 'İstanbul', 'Kadıköy', 'intermediate', true, 'player'),
  ('00000000-0000-0000-0000-0000000000b1', 'Kerem Test', 'İstanbul', 'Beşiktaş', 'advanced', true, 'player'),
  ('00000000-0000-0000-0000-0000000000c1', 'Admin Test', 'İstanbul', 'Şişli', 'pro', true, 'admin');

-- Testler seed verisinden bağımsız olsun.
delete from public.courts;

insert into public.courts (id, name, city, district, lat, lng, surfaces, has_outdoor, is_verified, submitted_by)
values
  ('00000000-0000-4000-8000-0000000000f1', 'Doğrulanmış Kort', 'İstanbul', 'Beşiktaş',
   41.04, 29.00, '{clay}', true, true, null),
  ('00000000-0000-4000-8000-0000000000f2', 'B Önerisi', 'İstanbul', 'Beşiktaş',
   41.05, 29.01, '{hard}', true, false, '00000000-0000-0000-0000-0000000000b1');

select ok(
  (select relrowsecurity from pg_class where oid = 'public.courts'::regclass),
  'courts tablosunda RLS açık'
);

-- Anonim kullanıcı.
set local role anon;
select throws_ok('select * from public.courts', '42501', null, 'anonim kullanıcı kortları okuyamaz');
select throws_ok('select public.is_admin()', '42501', null, 'anonim kullanıcı is_admin çağıramaz');
reset role;

-- A kullanıcısı (oyuncu).
set local role authenticated;
set local request.jwt.claims to
  '{"sub": "00000000-0000-0000-0000-0000000000a1", "role": "authenticated"}';

select is(public.is_admin(), false, 'oyuncu admin değil');
select results_eq(
  'select name from public.courts',
  $$values ('Doğrulanmış Kort')$$,
  'oyuncu doğrulanmış kortu görür, başkasının önerisini görmez'
);

select lives_ok(
  $$insert into public.courts (name, city, district, lat, lng, surfaces, has_indoor, submission_note)
    values ('A Önerisi', 'İstanbul', 'Kadıköy',
            40.99, 29.03, '{hard,clay,hard}', true, 'Kulübün içinde')$$,
  'oyuncu kort önerir'
);
select results_eq(
  $$select is_verified, submitted_by, surfaces::text from public.courts
    where name = 'A Önerisi'$$,
  $$values (false, '00000000-0000-0000-0000-0000000000a1'::uuid, '{hard,clay}'::text)$$,
  'öneri doğrulanmamış, gönderen sunucudan, zeminler sıralı ve tekrarsız'
);
select is(
  (select count(*)::int from public.courts),
  2,
  'oyuncu doğrulanmış kortu ve kendi önerisini görür'
);

select throws_ok(
  $$insert into public.courts (name, city, district, lat, lng, surfaces, has_outdoor, is_verified)
    values ('Sahte Onaylı', 'İstanbul', 'Kadıköy', 40.99, 29.03, '{hard}', true, true)$$,
  '42501', null,
  'oyuncu doğrulanmış kort ekleyemez'
);
select throws_ok(
  $$insert into public.courts (name, city, district, lat, lng, surfaces, has_outdoor, submitted_by)
    values ('Başkası Adına', 'İstanbul', 'Kadıköy', 40.99, 29.03, '{hard}', true,
            '00000000-0000-0000-0000-0000000000b1')$$,
  '42501', null,
  'oyuncu başkası adına öneri gönderemez'
);
select throws_ok(
  $$insert into public.courts (name, city, district, lat, lng, surfaces, has_outdoor, photos)
    values ('Fotoğraflı', 'İstanbul', 'Kadıköy', 40.99, 29.03, '{hard}', true,
            '{00000000-0000-4000-8000-0000000000a2/foto.jpg}')$$,
  '42501', null,
  'öneriye fotoğraf eklenemez'
);
select throws_ok(
  $$insert into public.courts (name, city, district, lat, lng, surfaces, has_outdoor)
    values ('Ters Koordinat', 'İstanbul', 'Kadıköy', 29.03, 40.99, '{hard}', true)$$,
  '23514', null,
  'Türkiye dışındaki koordinat reddedilir'
);
select throws_ok(
  $$insert into public.courts (name, city, district, lat, lng, surfaces, has_outdoor)
    values ('Yanlış İlçe', 'İstanbul', 'Çankaya', 40.99, 29.03, '{hard}', true)$$,
  '23503', null,
  'şehirle eşleşmeyen ilçe reddedilir'
);
select throws_ok(
  $$insert into public.courts (name, city, district, lat, lng, surfaces, has_outdoor)
    values ('Zeminsiz', 'İstanbul', 'Kadıköy', 40.99, 29.03, '{}', true)$$,
  '23514', null,
  'en az bir zemin gerekir'
);
select throws_ok(
  $$insert into public.courts (name, city, district, lat, lng, surfaces)
    values ('Ne Açık Ne Kapalı', 'İstanbul', 'Kadıköy', 40.99, 29.03, '{hard}')$$,
  '23514', null,
  'kort açık ya da kapalı olmalı'
);
select throws_ok(
  $$insert into public.courts (name, city, district, lat, lng, surfaces, has_outdoor, website)
    values ('Güvensiz Site', 'İstanbul', 'Kadıköy', 40.99, 29.03, '{hard}', true, 'http://ornek.com')$$,
  '23514', null,
  'web sitesi https olmalı'
);
select throws_ok(
  $$insert into public.courts (name, city, district, lat, lng, surfaces, has_outdoor, phone)
    values ('Kötü Telefon', 'İstanbul', 'Kadıköy', 40.99, 29.03, '{hard}', true, '0212 555 00 00')$$,
  '23514', null,
  'telefon +90 ve 10 hane biçiminde olmalı'
);
select throws_ok(
  $$insert into public.courts (name, city, district, lat, lng, surfaces, has_outdoor, elo)
    values ('Bilinmeyen Kolon', 'İstanbul', 'Kadıköy', 40.99, 29.03, '{hard}', true, 1)$$,
  '42703', null,
  'bilinmeyen kolon yazılamaz'
);
select throws_ok(
  $$insert into public.courts (id, name, city, district, lat, lng, surfaces, has_outdoor)
    values ('00000000-0000-4000-8000-0000000000a9', 'Kimlikli', 'İstanbul', 'Kadıköy', 40.99, 29.03, '{hard}', true)$$,
  '42501', null,
  'kimlik istemciden belirlenemez'
);

select lives_ok(
  $$update public.courts set is_verified = true, name = 'Ele Geçirildi'$$,
  'oyuncunun güncellemesi hata vermez ama hiçbir satıra dokunmaz'
);
select results_eq(
  $$select count(*)::int from public.courts where is_verified and name = 'Ele Geçirildi'$$,
  $$values (0)$$,
  'oyuncu kortu ya da kendi önerisini güncelleyemez'
);
select lives_ok('delete from public.courts', 'oyuncunun silmesi hata vermez');
select is(
  (select count(*)::int from public.courts),
  2,
  'oyuncu kort silemez'
);

-- Bekleyen öneri sınırı: A'nın 1 önerisi var, 4 tane daha ekleyebilir, 6.'sı reddedilir.
select lives_ok(
  $$insert into public.courts (name, city, district, lat, lng, surfaces, has_outdoor)
    select 'Öneri ' || n, 'İstanbul', 'Kadıköy', 40.99, 29.03, '{hard}', true
    from generate_series(2, 5) as n$$,
  'kullanıcı 5 bekleyen öneriye kadar ekleyebilir'
);
select throws_ok(
  $$insert into public.courts (name, city, district, lat, lng, surfaces, has_outdoor)
    values ('Öneri 6', 'İstanbul', 'Kadıköy', 40.99, 29.03, '{hard}', true)$$,
  'P0001', 'too many pending court suggestions',
  '6. bekleyen öneri reddedilir'
);

-- Depolama: oyuncu kort fotoğrafı yükleyemez.
select throws_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('court-photos', '00000000-0000-4000-8000-0000000000f1/foto.jpg')$$,
  '42501', null,
  'oyuncu kort fotoğrafı yükleyemez'
);
reset role;

-- C kullanıcısı (admin).
set local role authenticated;
set local request.jwt.claims to
  '{"sub": "00000000-0000-0000-0000-0000000000c1", "role": "authenticated"}';

select is(public.is_admin(), true, 'admin rolü tanınır');
select is(
  (select count(*)::int from public.courts),
  7,
  'admin bütün kortları ve önerileri görür'
);
select lives_ok(
  $$update public.courts set is_verified = true, photos = '{00000000-0000-4000-8000-0000000000a2/foto.jpg}'
    where name = 'A Önerisi'$$,
  'admin öneriyi onaylar ve fotoğraf ekler'
);
select ok(
  (select is_verified and updated_at >= created_at from public.courts
   where name = 'A Önerisi'),
  'onaylanan öneri doğrulanmış olur'
);
select lives_ok(
  $$insert into public.courts (name, city, district, lat, lng, surfaces, has_outdoor, is_verified)
    values ('Admin Kortu', 'Ankara', 'Çankaya', 39.90, 32.86, '{clay}', true, true)$$,
  'admin doğrudan doğrulanmış kort ekler'
);
select lives_ok(
  $$delete from public.courts where id = '00000000-0000-4000-8000-0000000000f2'$$,
  'admin öneriyi reddedip siler'
);
select is(
  (select count(*)::int from public.courts where id = '00000000-0000-4000-8000-0000000000f2'),
  0,
  'silinen öneri kalmaz'
);
select lives_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('court-photos', '00000000-0000-4000-8000-0000000000a2/foto.jpg')$$,
  'admin kort fotoğrafı yükler'
);
select throws_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('court-photos', 'kort/foto.png')$$,
  '42501', null,
  'admin de yalnızca "<kort id>/<dosya>.jpg" biçiminde yükler'
);
reset role;

-- B kullanıcısı onaylanan A önerisini artık görür.
set local role authenticated;
set local request.jwt.claims to
  '{"sub": "00000000-0000-0000-0000-0000000000b1", "role": "authenticated"}';
select ok(
  exists (select 1 from public.courts where name = 'A Önerisi'),
  'onaylanan öneri herkese görünür'
);
select is(
  (select count(*)::int from public.courts where not is_verified),
  0,
  'B, A''nın bekleyen önerilerini görmez'
);
reset role;

select results_eq(
  $$select public, file_size_limit, allowed_mime_types from storage.buckets where id = 'court-photos'$$,
  $$values (true, 2097152::bigint, array['image/jpeg'])$$,
  'court-photos bucket ayarları'
);

select * from finish();
rollback;
