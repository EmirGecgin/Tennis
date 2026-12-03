-- Hoca profili, doğrulama, hoca sohbeti, yorumlar ve görüntülenme testleri (docs/plans/faz-5.md).
begin;

create extension if not exists pgtap with schema extensions;

select plan(57);

-- H: İstanbul hocası, H2: Ankara hocası, S ve P: oyuncular, A: admin.
insert into auth.users (id, instance_id, aud, role, email)
select id::uuid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', email
from (values
  ('00000000-0000-0000-0000-0000000005a1', 'co-h@test.local'),
  ('00000000-0000-0000-0000-0000000005a2', 'co-h2@test.local'),
  ('00000000-0000-0000-0000-0000000005b1', 'co-s@test.local'),
  ('00000000-0000-0000-0000-0000000005c1', 'co-p@test.local'),
  ('00000000-0000-0000-0000-0000000005d1', 'co-a@test.local')
) as u (id, email);

insert into public.profiles (id, full_name, city, district, self_level, plays_singles, role)
values
  ('00000000-0000-0000-0000-0000000005a1', 'Hande Hoca', 'İstanbul', 'Kadıköy', 'pro', true, 'coach'),
  ('00000000-0000-0000-0000-0000000005a2', 'Arda Hoca', 'Ankara', 'Çankaya', 'pro', true, 'coach'),
  ('00000000-0000-0000-0000-0000000005b1', 'Selin Test', 'İstanbul', 'Kadıköy', 'beginner', true, 'player'),
  ('00000000-0000-0000-0000-0000000005c1', 'Polat Test', 'İstanbul', 'Üsküdar', 'intermediate', true, 'player'),
  ('00000000-0000-0000-0000-0000000005d1', 'Ayla Admin', 'İstanbul', 'Şişli', 'advanced', true, 'admin');

-- Testler seed verisinden bağımsız olsun (işlem sonunda geri alınır).
delete from public.reviews;
delete from public.coach_profiles;

create temporary table ids (name text primary key, id uuid not null);
grant select, insert on ids to authenticated;

-- Yapı ---------------------------------------------------------------------------

select ok(
  (select bool_and(relrowsecurity) from pg_class
   where oid in ('public.coach_profiles'::regclass, 'public.reviews'::regclass,
                 'public.coach_profile_views'::regclass)),
  'yeni tablolarda RLS açık'
);
select results_eq(
  $$select id, public from storage.buckets where id in ('coach-docs', 'coach-gallery') order by id$$,
  $$values ('coach-docs'::text, false), ('coach-gallery'::text, true)$$,
  'belgeler gizli, galeri herkese açık bucket'
);

-- Hoca profili ----------------------------------------------------------------------

set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000005c1", "role": "authenticated"}';
select throws_ok(
  $$insert into public.coach_profiles (headline, description, price_min, price_max, districts)
    values ('Yetişkinlere tenis dersi', repeat('Açıklama ', 6), 800, 1200, array['Üsküdar'])$$,
  '42501', null,
  'oyuncu rolündeki kullanıcı hoca profili açamaz'
);

set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000005a1", "role": "authenticated"}';
select throws_ok(
  $$insert into public.coach_profiles (headline, description, price_min, price_max, districts)
    values ('Yetişkinlere tenis dersi', repeat('Açıklama ', 6), 800, 1200, array['Çankaya'])$$,
  '23514', null,
  'başka şehrin ilçesi seçilemez'
);
select throws_ok(
  $$insert into public.coach_profiles (headline, description, price_min, price_max, districts)
    values ('Kısa', repeat('Açıklama ', 6), 800, 1200, array['Kadıköy'])$$,
  '23514', null,
  'başlık en az 10 karakter'
);
select throws_ok(
  $$insert into public.coach_profiles (headline, description, price_min, price_max, districts)
    values ('Yetişkinlere tenis dersi', repeat('Açıklama ', 6), 1500, 1000, array['Kadıköy'])$$,
  '23514', null,
  'en düşük fiyat en yüksekten büyük olamaz'
);
select throws_ok(
  $$insert into public.coach_profiles (headline, description, price_min, price_max, districts)
    values ('Yetişkinlere tenis dersi', repeat('Açıklama ', 6), 50, 1000, array['Kadıköy'])$$,
  '23514', null,
  'fiyat en az 100 TL'
);
select throws_ok(
  $$insert into public.coach_profiles (headline, description, price_min, price_max, districts, gallery)
    values ('Yetişkinlere tenis dersi', repeat('Açıklama ', 6), 800, 1200, array['Kadıköy'],
            array['00000000-0000-0000-0000-0000000005b1/a.jpg'])$$,
  '23514', null,
  'galeride başkasının klasörü olamaz'
);
select throws_ok(
  $$insert into public.coach_profiles (headline, description, price_min, price_max, districts, certifications)
    values ('Yetişkinlere tenis dersi', repeat('Açıklama ', 6), 800, 1200, array['Kadıköy'],
            '[{"name": "TTF", "year": 1800}]')$$,
  '23514', null,
  'sertifika yılı geçerli olmalı'
);
select lives_ok(
  $$insert into public.coach_profiles (headline, description, price_min, price_max, districts, certifications, gallery)
    values ('  Yetişkinlere tenis dersi  ', repeat('Açıklama ', 6), 800, 1200,
            array['Kadıköy', 'Ataşehir', 'Kadıköy'],
            '[{"name": "TTF 2. Kademe Antrenör", "issuer": "TTF", "year": 2019}]',
            array['00000000-0000-0000-0000-0000000005a1/kort.jpg'])$$,
  'hoca kendi profilini açar'
);
select results_eq(
  $$select headline, districts, verification_status::text, is_listed
    from public.coach_profiles where user_id = '00000000-0000-0000-0000-0000000005a1'$$,
  $$values ('Yetişkinlere tenis dersi'::text, array['Ataşehir', 'Kadıköy']::text[], 'none'::text, true)$$,
  'boşluklar kırpılır, ilçeler tekrarsız ve sıralı; profil hemen listelenir'
);
select throws_ok(
  $$update public.coach_profiles set verification_status = 'verified'
    where user_id = '00000000-0000-0000-0000-0000000005a1'$$,
  '42501', null,
  'hoca kendini doğrulanmış yapamaz'
);
select throws_ok(
  $$update public.coach_profiles set rating_avg = 5 where user_id = '00000000-0000-0000-0000-0000000005a1'$$,
  '42501', null,
  'hoca puanını değiştiremez'
);
select throws_ok(
  $$update public.coach_profiles set is_featured_until = now() + interval '7 days'
    where user_id = '00000000-0000-0000-0000-0000000005a1'$$,
  '42501', null,
  'hoca kendini öne çıkaramaz'
);

set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000005a2", "role": "authenticated"}';
select lives_ok(
  $$insert into public.coach_profiles (headline, description, price_min, price_max, districts)
    values ('Ankara''da çocuklara tenis', repeat('Açıklama ', 6), 600, 600, array['Çankaya'])$$,
  'Ankara hocası profilini açar'
);

-- Görünürlük ---------------------------------------------------------------------------

set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000005b1", "role": "authenticated"}';
select is((select count(*)::int from public.coach_profiles), 2, 'öğrenci listelenen hocaları görür');

set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000005a1", "role": "authenticated"}';
update public.coach_profiles set is_listed = false where user_id = '00000000-0000-0000-0000-0000000005a1';
select is(
  (select count(*)::int from public.coach_profiles where user_id = '00000000-0000-0000-0000-0000000005a1'),
  1,
  'gizlenen hoca kendi profilini görmeye devam eder'
);
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000005b1", "role": "authenticated"}';
select is(
  (select count(*)::int from public.coach_profiles where user_id = '00000000-0000-0000-0000-0000000005a1'),
  0,
  'listeden gizlenen hoca başkasına görünmez'
);
select throws_ok(
  $$select public.start_coach_conversation('00000000-0000-0000-0000-0000000005a1')$$,
  'P0002', null,
  'listelenmeyen hocaya mesaj başlatılamaz'
);
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000005a1", "role": "authenticated"}';
update public.coach_profiles set is_listed = true where user_id = '00000000-0000-0000-0000-0000000005a1';

set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000005c1", "role": "authenticated"}';
insert into public.blocks (blocked_id) values ('00000000-0000-0000-0000-0000000005a2');
select is(
  (select count(*)::int from public.coach_profiles where user_id = '00000000-0000-0000-0000-0000000005a2'),
  0,
  'engellenen hoca görünmez'
);
select throws_ok(
  $$select public.start_coach_conversation('00000000-0000-0000-0000-0000000005a2')$$,
  '42501', null,
  'engellenen hocaya mesaj başlatılamaz'
);

-- Doğrulama (karar 3) ---------------------------------------------------------------

set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000005a1", "role": "authenticated"}';
select throws_ok(
  $$select public.request_coach_verification()$$,
  'P0001', null,
  'belge yüklemeden doğrulama istenemez'
);
select lives_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('coach-docs', '00000000-0000-0000-0000-0000000005a1/sertifika.jpg')$$,
  'hoca kendi klasörüne belge yükler'
);
select lives_ok($$select public.request_coach_verification()$$, 'hoca doğrulama ister');
select results_eq(
  $$select verification_status::text, verification_requested_at is not null
    from public.coach_profiles where user_id = '00000000-0000-0000-0000-0000000005a1'$$,
  $$values ('pending'::text, true)$$,
  'talep bekliyor'
);
select throws_ok(
  $$select public.request_coach_verification()$$,
  'P0001', null,
  'bekleyen talep tekrar gönderilemez'
);
-- Storage API silmeyi bu ayarla ve kullanıcının yetkisiyle yapar; testte aynısı.
set local storage.allow_delete_query = 'true';
delete from storage.objects where bucket_id = 'coach-docs';
select is(
  (select count(*)::int from storage.objects where bucket_id = 'coach-docs'),
  1,
  'inceleme beklerken belge silinemez'
);
select throws_ok(
  $$select public.review_coach_verification('00000000-0000-0000-0000-0000000005a1', true)$$,
  '42501', null,
  'hoca kendi talebini onaylayamaz'
);

set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000005b1", "role": "authenticated"}';
select is(
  (select count(*)::int from storage.objects where bucket_id = 'coach-docs'),
  0,
  'başkası belgeleri göremez'
);
select throws_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('coach-docs', '00000000-0000-0000-0000-0000000005a1/sahte.jpg')$$,
  '42501', null,
  'başkasının klasörüne belge yüklenemez'
);

set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000005d1", "role": "authenticated"}';
select is(
  (select count(*)::int from storage.objects where bucket_id = 'coach-docs'),
  1,
  'admin belgeleri görür'
);
select lives_ok(
  $$select public.review_coach_verification('00000000-0000-0000-0000-0000000005a1', true)$$,
  'admin onaylar'
);
select results_eq(
  $$select verification_status::text, verified_at is not null
    from public.coach_profiles where user_id = '00000000-0000-0000-0000-0000000005a1'$$,
  $$values ('verified'::text, true)$$,
  'hoca doğrulandı'
);

reset role;
update public.coach_profiles set verification_status = 'pending'
where user_id = '00000000-0000-0000-0000-0000000005a2';
select lives_ok(
  $$select public.review_coach_verification('00000000-0000-0000-0000-0000000005a2', false, ' Belge okunmuyor ')$$,
  'SQL konsolundan (oturumsuz) ret verilebilir'
);
select results_eq(
  $$select verification_status::text, verification_note
    from public.coach_profiles where user_id = '00000000-0000-0000-0000-0000000005a2'$$,
  $$values ('rejected'::text, 'Belge okunmuyor'::text)$$,
  'ret notu kırpılarak saklanır'
);

-- Hoca sohbeti (karar 5, 7) ----------------------------------------------------------

set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000005b1", "role": "authenticated"}';
insert into ids select 'conv', public.start_coach_conversation('00000000-0000-0000-0000-0000000005a1');
select is(
  public.start_coach_conversation('00000000-0000-0000-0000-0000000005a1', true),
  (select id from ids where name = 'conv'),
  'aynı hocayla ikinci istek aynı sohbeti döndürür'
);
select public.start_coach_conversation('00000000-0000-0000-0000-0000000005a1', true);
select is(
  (select count(*)::int from public.messages
   where conversation_id = (select id from ids where name = 'conv') and is_system and body = 'trial_requested'),
  1,
  'deneme dersi isteği 24 saatte bir sistem mesajı ekler'
);
select results_eq(
  $$select coach_id::text, other_user_id::text from public.my_conversations()
    where conversation_id = (select id from ids where name = 'conv')$$,
  $$values ('00000000-0000-0000-0000-0000000005a1'::text, '00000000-0000-0000-0000-0000000005a1'::text)$$,
  'sohbet listesi hocayı döndürür'
);

set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000005a1", "role": "authenticated"}';
select throws_ok(
  $$select public.start_coach_conversation('00000000-0000-0000-0000-0000000005a1')$$,
  '23514', null,
  'hoca kendine mesaj başlatamaz'
);
select is(
  (select count(*)::int from public.conversation_members where conversation_id = (select id from ids where name = 'conv')),
  2,
  'hoca sohbetin üyesi'
);

-- Yorumlar (karar 6) ---------------------------------------------------------------

set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000005b1", "role": "authenticated"}';
select is(
  public.can_review_coach('00000000-0000-0000-0000-0000000005a1'),
  false,
  'hoca henüz yazmadıysa yorum yazılamaz'
);
select throws_ok(
  $$insert into public.reviews (coach_id, rating) values ('00000000-0000-0000-0000-0000000005a1', 5)$$,
  '42501', null,
  'kural karşılanmadan yorum eklenemez'
);

set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000005a1", "role": "authenticated"}';
insert into public.messages (conversation_id, body)
values ((select id from ids where name = 'conv'), 'Merhaba, cumartesi sabah uygun.');

set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000005b1", "role": "authenticated"}';
select is(
  public.can_review_coach('00000000-0000-0000-0000-0000000005a1'),
  true,
  'hoca yanıt verince yorum yazılabilir'
);
select lives_ok(
  $$insert into public.reviews (coach_id, rating, comment)
    values ('00000000-0000-0000-0000-0000000005a1', 4, '  Sabırlı ve net anlatıyor.  ')$$,
  'öğrenci yorum yazar'
);
select throws_ok(
  $$insert into public.reviews (coach_id, rating) values ('00000000-0000-0000-0000-0000000005a1', 5)$$,
  '23505', null,
  'kişi başı tek yorum'
);

set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000005c1", "role": "authenticated"}';
insert into ids select 'conv-p', public.start_coach_conversation('00000000-0000-0000-0000-0000000005a1');
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000005a1", "role": "authenticated"}';
insert into public.messages (conversation_id, body) values ((select id from ids where name = 'conv-p'), 'Selam!');
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000005c1", "role": "authenticated"}';
insert into public.reviews (coach_id, rating) values ('00000000-0000-0000-0000-0000000005a1', 2);
select results_eq(
  $$select rating_avg, rating_count from public.coach_profiles where user_id = '00000000-0000-0000-0000-0000000005a1'$$,
  $$values (3.00::numeric(3, 2), 2)$$,
  'puan ortalaması ve sayısı güncellenir'
);
update public.reviews set rating = 5 where author_id = '00000000-0000-0000-0000-0000000005b1';
select is(
  (select count(*)::int from public.reviews where author_id = '00000000-0000-0000-0000-0000000005b1' and rating = 4),
  1,
  'başkasının yorumu değiştirilemez'
);

set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000005b1", "role": "authenticated"}';
update public.reviews set rating = 5 where author_id = '00000000-0000-0000-0000-0000000005b1';
select results_eq(
  $$select r.comment, c.rating_avg from public.reviews r
    join public.coach_profiles c on c.user_id = r.coach_id
    where r.author_id = '00000000-0000-0000-0000-0000000005b1'$$,
  $$values ('Sabırlı ve net anlatıyor.'::text, 3.50::numeric(3, 2))$$,
  'yazar yorumunu düzenler; yorum kırpılır, ortalama değişir'
);
delete from public.reviews where author_id = '00000000-0000-0000-0000-0000000005b1';
select results_eq(
  $$select rating_avg, rating_count from public.coach_profiles where user_id = '00000000-0000-0000-0000-0000000005a1'$$,
  $$values (2.00::numeric(3, 2), 1)$$,
  'yorum silinince ortalama yeniden hesaplanır'
);
select lives_ok(
  $$insert into public.reports (target_type, target_id, reason)
    values ('review', (select id from public.reviews limit 1), 'spam')$$,
  'yorum şikâyet edilebilir'
);
select lives_ok(
  $$insert into public.reports (target_type, target_id, reason)
    values ('coach', '00000000-0000-0000-0000-0000000005a1', 'fake_profile')$$,
  'hoca profili şikâyet edilebilir'
);

set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000005a1", "role": "authenticated"}';
select is(public.can_review_coach('00000000-0000-0000-0000-0000000005a1'), false, 'hoca kendine yorum yazamaz');

-- Görüntülenme ve panel (karar 8) ----------------------------------------------------

set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000005b1", "role": "authenticated"}';
select public.record_coach_view('00000000-0000-0000-0000-0000000005a1');
select public.record_coach_view('00000000-0000-0000-0000-0000000005a1');
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000005c1", "role": "authenticated"}';
select public.record_coach_view('00000000-0000-0000-0000-0000000005a1');
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000005a1", "role": "authenticated"}';
select public.record_coach_view('00000000-0000-0000-0000-0000000005a1');
select results_eq(
  $$select views_30d, conversations_30d from public.my_coach_stats()$$,
  $$values (2, 2)$$,
  'görüntülenme kişi başı günde bir, hoca kendini saymaz; iki yeni sohbet'
);
select throws_ok(
  $$select * from public.coach_profile_views$$,
  '42501', null,
  'kimin baktığı okunamaz'
);

set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-0000000005b1", "role": "authenticated"}';
select results_eq(
  $$select views_30d, conversations_30d from public.my_coach_stats()$$,
  $$values (0, 0)$$,
  'panel yalnızca kendi sayılarını verir'
);
select lives_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('coach-gallery', '00000000-0000-0000-0000-0000000005b1/foto.jpg')$$,
  'galeri klasörüne yalnızca kendi adına yüklenir (yükleme izni klasöre bağlı)'
);
select throws_ok(
  $$insert into storage.objects (bucket_id, name)
    values ('coach-gallery', '00000000-0000-0000-0000-0000000005a1/foto.jpg')$$,
  '42501', null,
  'başkasının galerisine yüklenemez'
);

select * from finish();
rollback;
