-- Yerel geliştirme için örnek veriler. `supabase db reset` ile yüklenir; buluta GİTMEZ.
-- Gerçek olmayan her bilgi açıkça "ÖRNEK" diye işaretlenir.

-- Kortlar (Faz 2). Hepsi uydurma: ad "ÖRNEK" ile başlar, konum yalnızca ilçenin yaklaşık
-- merkezidir, adres/telefon/web sitesi/fotoğraf bilerek boştur. Gerçek kort verisi Emir'den
-- gelecek ve migration ile girilecek.
insert into public.courts
  (id, name, city, district, lat, lng, surfaces, has_indoor, has_outdoor, court_count, is_verified)
values
  ('5eed0000-0000-4000-8000-000000000001', 'ÖRNEK Kort 1', 'İstanbul', 'Beşiktaş',
   41.0430, 29.0070, '{clay,hard}', true, true, 4, true),
  ('5eed0000-0000-4000-8000-000000000002', 'ÖRNEK Kort 2', 'İstanbul', 'Kadıköy',
   40.9900, 29.0280, '{hard}', false, true, 2, true),
  ('5eed0000-0000-4000-8000-000000000003', 'ÖRNEK Kort 3', 'İstanbul', 'Sarıyer',
   41.1670, 29.0500, '{clay}', false, true, 6, true),
  ('5eed0000-0000-4000-8000-000000000004', 'ÖRNEK Kort 4', 'İstanbul', 'Ataşehir',
   40.9840, 29.1070, '{hard,carpet}', true, false, 3, true),
  ('5eed0000-0000-4000-8000-000000000005', 'ÖRNEK Kort 5', 'İstanbul', 'Bakırköy',
   40.9810, 28.8720, '{clay}', true, true, null, true),
  ('5eed0000-0000-4000-8000-000000000006', 'ÖRNEK Kort 6', 'İstanbul', 'Şişli',
   41.0600, 28.9870, '{hard}', true, false, 1, true),
  ('5eed0000-0000-4000-8000-000000000007', 'ÖRNEK Kort 7', 'İstanbul', 'Üsküdar',
   41.0230, 29.0150, '{grass}', false, true, 2, true),
  ('5eed0000-0000-4000-8000-000000000008', 'ÖRNEK Kort 8', 'İstanbul', 'Maltepe',
   40.9350, 29.1310, '{clay,hard}', false, true, 5, true)
on conflict (id) do nothing;

-- Oyuncular (Faz 3). Hepsi kurgusal: e-postalar `@test.local` (yalnızca yerel Mailpit'e
-- düşer), bio'ları "ÖRNEK" ile başlar, fotoğrafları yok. Yerelde bu adreslerle kodla giriş
-- yapılıp karşı taraf rolü oynanabilir.
insert into auth.users (
  id, instance_id, aud, role, email, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
select
  p.id::uuid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
  p.email, now(), '{"provider": "email", "providers": ["email"]}', '{}', now(), now(),
  '', '', '', ''
from (values
  ('5eed0000-0000-4000-8000-000000000101', 'ornek-zeynep@test.local'),
  ('5eed0000-0000-4000-8000-000000000102', 'ornek-mert@test.local'),
  ('5eed0000-0000-4000-8000-000000000103', 'ornek-ayse@test.local'),
  ('5eed0000-0000-4000-8000-000000000104', 'ornek-burak@test.local'),
  ('5eed0000-0000-4000-8000-000000000105', 'ornek-selin@test.local'),
  ('5eed0000-0000-4000-8000-000000000106', 'ornek-emre@test.local'),
  ('5eed0000-0000-4000-8000-000000000107', 'ornek-deniz@test.local'),
  ('5eed0000-0000-4000-8000-000000000108', 'ornek-ozan@test.local'),
  ('5eed0000-0000-4000-8000-000000000109', 'ornek-ece@test.local'),
  ('5eed0000-0000-4000-8000-000000000110', 'ornek-hakan@test.local')
) as p (id, email)
on conflict (id) do nothing;

insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
select u.id::text, u.id, jsonb_build_object('sub', u.id::text, 'email', u.email), 'email', now(), now()
from auth.users u
where u.email like 'ornek-%@test.local'
  and not exists (select 1 from auth.identities i where i.user_id = u.id and i.provider = 'email');

insert into public.profiles (
  id, full_name, bio, city, district, self_level, plays_singles, plays_doubles, availability, role
)
values
  ('5eed0000-0000-4000-8000-000000000101', 'Zeynep Aksoy', 'ÖRNEK oyuncu. Hafta sonu sabahları toprakta oynamayı severim.',
   'İstanbul', 'Kadıköy', 'intermediate', true, true,
   '{"tue": ["evening"], "thu": ["evening"], "sat": ["morning"], "sun": ["morning"]}', 'player'),
  ('5eed0000-0000-4000-8000-000000000102', 'Mert Yalçın', 'ÖRNEK oyuncu. Servis-vole, hızlı maç.',
   'İstanbul', 'Beşiktaş', 'advanced', true, false,
   '{"mon": ["evening"], "wed": ["evening"], "sat": ["afternoon"]}', 'player'),
  ('5eed0000-0000-4000-8000-000000000103', 'Ayşe Korkmaz', 'ÖRNEK oyuncu. Yeni başladım, ralli arkadaşı arıyorum.',
   'İstanbul', 'Üsküdar', 'beginner', true, true,
   '{"tue": ["morning"], "fri": ["afternoon"], "sun": ["afternoon"]}', 'player'),
  ('5eed0000-0000-4000-8000-000000000104', 'Burak Şen', 'ÖRNEK oyuncu. Çiftlerde file önü benden.',
   'İstanbul', 'Ataşehir', 'intermediate', false, true,
   '{"wed": ["evening"], "fri": ["evening"], "sat": ["morning", "afternoon"]}', 'player'),
  ('5eed0000-0000-4000-8000-000000000105', 'Selin Ergün', 'ÖRNEK oyuncu. Lise takımında oynadım, maç kondisyonu arıyorum.',
   'İstanbul', 'Sarıyer', 'advanced', true, true,
   '{"mon": ["morning"], "thu": ["evening"], "sun": ["morning"]}', 'player'),
  ('5eed0000-0000-4000-8000-000000000106', 'Emre Doğan', 'ÖRNEK hoca. Yetişkinlere başlangıç ve orta seviye ders.',
   'İstanbul', 'Şişli', 'pro', true, true,
   '{"mon": ["afternoon"], "tue": ["afternoon"], "wed": ["afternoon"]}', 'coach'),
  ('5eed0000-0000-4000-8000-000000000107', 'Deniz Kaplan', 'ÖRNEK oyuncu. Akşam işten sonra bir set atalım.',
   'İstanbul', 'Kadıköy', 'intermediate', true, false,
   '{"mon": ["evening"], "tue": ["evening"], "wed": ["evening"], "thu": ["evening"]}', 'player'),
  ('5eed0000-0000-4000-8000-000000000108', 'Ozan Tekin', 'ÖRNEK oyuncu.',
   'İstanbul', 'Maltepe', 'beginner', true, false,
   '{"sat": ["morning"]}', 'player'),
  ('5eed0000-0000-4000-8000-000000000109', 'Ece Bulut', 'ÖRNEK oyuncu. Kapalı kortta kış antrenmanı.',
   'İstanbul', 'Bakırköy', 'intermediate', true, true,
   '{"wed": ["morning"], "sat": ["afternoon"], "sun": ["afternoon"]}', 'player'),
  ('5eed0000-0000-4000-8000-000000000110', 'Hakan Uçar', 'ÖRNEK oyuncu. Ankara''dan, iş için İstanbul''dayım.',
   'Ankara', 'Çankaya', 'advanced', true, true,
   '{"sat": ["morning"], "sun": ["morning"]}', 'player')
on conflict (id) do nothing;

-- Elo, güven puanı ve son aktiflik çeşitlensin (istemci bunları yazamaz, seed yazar).
update public.profiles p
set elo = v.elo, trust_score = v.trust, last_active_at = date_trunc('day', now() - v.ago, 'Europe/Istanbul')
from (values
  ('5eed0000-0000-4000-8000-000000000101'::uuid, 1235, 100, interval '0 days'),
  ('5eed0000-0000-4000-8000-000000000102'::uuid, 1452, 96, interval '1 day'),
  ('5eed0000-0000-4000-8000-000000000103'::uuid, 1010, 100, interval '0 days'),
  ('5eed0000-0000-4000-8000-000000000104'::uuid, 1188, 88, interval '3 days'),
  ('5eed0000-0000-4000-8000-000000000105'::uuid, 1390, 100, interval '0 days'),
  ('5eed0000-0000-4000-8000-000000000106'::uuid, 1640, 100, interval '2 days'),
  ('5eed0000-0000-4000-8000-000000000107'::uuid, 1262, 72, interval '0 days'),
  ('5eed0000-0000-4000-8000-000000000108'::uuid, 990, 58, interval '20 days'),
  ('5eed0000-0000-4000-8000-000000000109'::uuid, 1205, 94, interval '6 days'),
  ('5eed0000-0000-4000-8000-000000000110'::uuid, 1420, 100, interval '1 day')
) as v (id, elo, trust, ago)
where p.id = v.id;

-- Bir açık ilan: Burak çiftlere 4. kişi arıyor (seed her yüklendiğinde saatler ileri alınır).
insert into public.match_requests (
  id, from_user, type, proposed_times, city, district, level_min, level_max, message
)
values (
  '5eed0000-0000-4000-8000-000000000201', '5eed0000-0000-4000-8000-000000000104', 'doubles_fourth',
  -- İstanbul saatiyle yarın ve 3 gün sonra 19:00.
  array[date_trunc('day', now(), 'Europe/Istanbul') + interval '1 day 19 hours',
        date_trunc('day', now(), 'Europe/Istanbul') + interval '3 days 19 hours'],
  'İstanbul', 'Ataşehir', 'intermediate', 'advanced', 'ÖRNEK ilan. Çiftlere 4. kişi arıyoruz, kort ayarlı.'
)
on conflict (id) do update
  set proposed_times = excluded.proposed_times, status = 'pending',
      accepted_time = null, accepted_by = null, responded_at = null, to_user = null;

-- Maçlar (Faz 4). Zeynep'in geçmişi: Elo grafiği ve maç listesi dolu görünsün. Mert'in
-- girdiği bir sonuç Zeynep'in onayını bekler; Deniz'le yarın akşam bir maç var.
-- Elo geçmişi yalnızca Zeynep için yazıldı (son değer profildeki 1235 ile aynı).
insert into public.matches (
  id, type, player_a, player_b, scheduled_at, status, score, winner,
  submitted_by, submitted_at, confirmed_by, confirmed_at
)
values
  ('5eed0000-0000-4000-8000-000000000301', 'singles',
   '5eed0000-0000-4000-8000-000000000101', '5eed0000-0000-4000-8000-000000000107',
   date_trunc('day', now(), 'Europe/Istanbul') - interval '20 days' + interval '19 hours', 'completed',
   '[{"a":6,"b":4},{"a":6,"b":3}]', '5eed0000-0000-4000-8000-000000000101',
   '5eed0000-0000-4000-8000-000000000101', now() - interval '20 days',
   '5eed0000-0000-4000-8000-000000000107', now() - interval '20 days'),
  ('5eed0000-0000-4000-8000-000000000302', 'singles',
   '5eed0000-0000-4000-8000-000000000101', '5eed0000-0000-4000-8000-000000000109',
   date_trunc('day', now(), 'Europe/Istanbul') - interval '15 days' + interval '10 hours', 'completed',
   '[{"a":4,"b":6},{"a":6,"b":7,"tb":[4,7]}]', '5eed0000-0000-4000-8000-000000000109',
   '5eed0000-0000-4000-8000-000000000109', now() - interval '15 days',
   '5eed0000-0000-4000-8000-000000000101', now() - interval '14 days'),
  ('5eed0000-0000-4000-8000-000000000303', 'practice',
   '5eed0000-0000-4000-8000-000000000103', '5eed0000-0000-4000-8000-000000000101',
   date_trunc('day', now(), 'Europe/Istanbul') - interval '12 days' + interval '9 hours', 'completed',
   null, null,
   '5eed0000-0000-4000-8000-000000000103', now() - interval '12 days',
   '5eed0000-0000-4000-8000-000000000101', now() - interval '12 days'),
  ('5eed0000-0000-4000-8000-000000000304', 'singles',
   '5eed0000-0000-4000-8000-000000000107', '5eed0000-0000-4000-8000-000000000101',
   date_trunc('day', now(), 'Europe/Istanbul') - interval '8 days' + interval '20 hours', 'completed',
   '[{"a":3,"b":6},{"a":6,"b":3},{"a":0,"b":1,"mtb":[7,10]}]', '5eed0000-0000-4000-8000-000000000101',
   '5eed0000-0000-4000-8000-000000000101', now() - interval '8 days',
   '5eed0000-0000-4000-8000-000000000107', now() - interval '7 days'),
  ('5eed0000-0000-4000-8000-000000000305', 'singles',
   '5eed0000-0000-4000-8000-000000000101', '5eed0000-0000-4000-8000-000000000105',
   date_trunc('day', now(), 'Europe/Istanbul') - interval '4 days' + interval '9 hours', 'completed',
   '[{"a":2,"b":6},{"a":6,"b":4},{"a":7,"b":5}]', '5eed0000-0000-4000-8000-000000000101',
   '5eed0000-0000-4000-8000-000000000101', now() - interval '4 days',
   '5eed0000-0000-4000-8000-000000000105', now() - interval '4 days'),
  ('5eed0000-0000-4000-8000-000000000306', 'singles',
   '5eed0000-0000-4000-8000-000000000102', '5eed0000-0000-4000-8000-000000000101',
   date_trunc('day', now(), 'Europe/Istanbul') - interval '2 days' + interval '19 hours', 'awaiting_result',
   '[{"a":6,"b":2},{"a":6,"b":1}]', '5eed0000-0000-4000-8000-000000000102',
   '5eed0000-0000-4000-8000-000000000102', now() - interval '1 day',
   null, null),
  ('5eed0000-0000-4000-8000-000000000307', 'singles',
   '5eed0000-0000-4000-8000-000000000101', '5eed0000-0000-4000-8000-000000000107',
   date_trunc('day', now(), 'Europe/Istanbul') + interval '1 day 19 hours', 'scheduled',
   null, null, null, null, null, null)
on conflict (id) do nothing;

insert into public.elo_history (user_id, match_id, elo_before, elo_after, created_at)
values
  ('5eed0000-0000-4000-8000-000000000101', '5eed0000-0000-4000-8000-000000000301', 1200, 1220, now() - interval '20 days'),
  ('5eed0000-0000-4000-8000-000000000101', '5eed0000-0000-4000-8000-000000000302', 1220, 1199, now() - interval '14 days'),
  ('5eed0000-0000-4000-8000-000000000101', '5eed0000-0000-4000-8000-000000000304', 1199, 1217, now() - interval '7 days'),
  ('5eed0000-0000-4000-8000-000000000101', '5eed0000-0000-4000-8000-000000000305', 1217, 1235, now() - interval '4 days')
on conflict (user_id, match_id) do nothing;

-- Hocalar (Faz 5). Emre Doğan mevcut ÖRNEK hoca; iki yeni ÖRNEK hoca eklenir. Fotoğrafsız;
-- biri doğrulanmış, biri öne çıkan. Yorumlar yalnızca hocanın yanıt verdiği sohbetlerden.
insert into auth.users (
  id, instance_id, aud, role, email, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
select id::uuid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', email,
  now(), '{"provider": "email", "providers": ["email"]}', '{}', now(), now(), '', '', '', ''
from (values
  ('5eed0000-0000-4000-8000-000000000111', 'ornek-gizem@test.local'),
  ('5eed0000-0000-4000-8000-000000000112', 'ornek-kaan@test.local')
) as u (id, email)
on conflict (id) do nothing;

insert into auth.identities (provider_id, user_id, identity_data, provider, created_at, updated_at)
select u.id::text, u.id, jsonb_build_object('sub', u.id::text, 'email', u.email), 'email', now(), now()
from auth.users u
where u.email in ('ornek-gizem@test.local', 'ornek-kaan@test.local')
on conflict do nothing;

insert into public.profiles (
  id, full_name, bio, city, district, self_level, plays_singles, plays_doubles, availability, role
)
values
  ('5eed0000-0000-4000-8000-000000000111', 'Gizem Arslan', 'ÖRNEK hoca. Çocuk ve genç oyuncular.',
   'İstanbul', 'Beşiktaş', 'pro', true, true, '{"sat": ["morning"], "sun": ["morning"]}', 'coach'),
  ('5eed0000-0000-4000-8000-000000000112', 'Kaan Öztürk', 'ÖRNEK hoca. Maç taktiği ve servis.',
   'İstanbul', 'Ataşehir', 'pro', true, false, '{"tue": ["evening"], "thu": ["evening"]}', 'coach')
on conflict (id) do nothing;

insert into public.coach_profiles (
  user_id, headline, description, price_min, price_max, districts, certifications,
  verification_status, verified_at, is_featured_until
)
values
  ('5eed0000-0000-4000-8000-000000000106', 'Yetişkinlere sıfırdan tenis',
   'ÖRNEK ilan. Hiç raket tutmamış yetişkinlerle forehand, backhand ve servisin temellerini kuruyoruz. Dersler 60 dakika, top ve raket bende.',
   900, 1200, array['Beşiktaş', 'Şişli'],
   '[{"name": "TTF 2. Kademe Antrenör", "issuer": "TTF", "year": 2018}]',
   'verified', now() - interval '20 days', null),
  ('5eed0000-0000-4000-8000-000000000111', 'Çocuklara oyunla tenis (6–14 yaş)',
   'ÖRNEK ilan. Mini tenis ve kırmızı/turuncu top ile çocuklara koordinasyon ve oyun sevgisi. Küçük gruplar ya da birebir.',
   700, 1000, array['Beşiktaş', 'Sarıyer', 'Şişli'],
   '[{"name": "TTF 1. Kademe Antrenör", "issuer": "TTF", "year": 2021}]',
   'none', null, now() + interval '7 days'),
  ('5eed0000-0000-4000-8000-000000000112', 'Maç oyuncusuna taktik ve servis',
   'ÖRNEK ilan. Turnuvaya hazırlanan orta-ileri seviye oyuncularla servis, return ve maç planı. Video analizli dersler.',
   1500, 2000, array['Ataşehir', 'Kadıköy', 'Üsküdar'],
   '[]', 'none', null, null)
on conflict (user_id) do nothing;

-- Zeynep'in Emre Hoca ile sohbeti (hoca yanıtlamış) ve yorumu; Deniz'in Emre Hoca yorumu.
insert into public.conversations (id, coach_id, last_message_at)
values
  ('5eed0000-0000-4000-8000-000000000401', '5eed0000-0000-4000-8000-000000000106', now() - interval '3 days'),
  ('5eed0000-0000-4000-8000-000000000402', '5eed0000-0000-4000-8000-000000000106', now() - interval '9 days')
on conflict (id) do nothing;

insert into public.conversation_members (conversation_id, user_id, last_read_at)
values
  ('5eed0000-0000-4000-8000-000000000401', '5eed0000-0000-4000-8000-000000000101', now()),
  ('5eed0000-0000-4000-8000-000000000401', '5eed0000-0000-4000-8000-000000000106', now()),
  ('5eed0000-0000-4000-8000-000000000402', '5eed0000-0000-4000-8000-000000000107', now()),
  ('5eed0000-0000-4000-8000-000000000402', '5eed0000-0000-4000-8000-000000000106', now())
on conflict do nothing;

insert into public.messages (conversation_id, sender_id, is_system, body, created_at)
select * from (values
  ('5eed0000-0000-4000-8000-000000000401'::uuid, null::uuid, true, 'trial_requested', now() - interval '4 days'),
  ('5eed0000-0000-4000-8000-000000000401', '5eed0000-0000-4000-8000-000000000101', false, 'ÖRNEK mesaj. Cumartesi sabah deneme dersi olur mu?', now() - interval '4 days'),
  ('5eed0000-0000-4000-8000-000000000401', '5eed0000-0000-4000-8000-000000000106', false, 'ÖRNEK mesaj. Olur, 09:00 Maçka kortlarında görüşelim.', now() - interval '3 days'),
  ('5eed0000-0000-4000-8000-000000000402', '5eed0000-0000-4000-8000-000000000107', false, 'ÖRNEK mesaj. Backhand üzerine çalışmak istiyorum.', now() - interval '10 days'),
  ('5eed0000-0000-4000-8000-000000000402', '5eed0000-0000-4000-8000-000000000106', false, 'ÖRNEK mesaj. Tabii, salı akşam uygunum.', now() - interval '9 days')
) as m (conversation_id, sender_id, is_system, body, created_at)
where not exists (
  select 1 from public.messages x where x.conversation_id = m.conversation_id
);

insert into public.reviews (coach_id, author_id, rating, comment)
values
  ('5eed0000-0000-4000-8000-000000000106', '5eed0000-0000-4000-8000-000000000101', 5,
   'ÖRNEK yorum. Sabırlı, her dersin sonunda ne çalışacağımı yazıyor.'),
  ('5eed0000-0000-4000-8000-000000000106', '5eed0000-0000-4000-8000-000000000107', 4,
   'ÖRNEK yorum. Backhand''im oturdu, kort ayarlamada biraz esneklik iyi olurdu.')
on conflict (coach_id, author_id) do nothing;

-- Push gönderimi (Faz 6A): veritabanı `send-push`'u bu adresten dürter. YALNIZCA YEREL:
-- sır gerçek değil, `supabase/functions/.env` içindeki `PUSH_DISPATCH_SECRET` ile aynı.
-- Bulutta bu iki vault kaydını Emir panelden girer (DEVIR'deki adımlar).
select vault.create_secret(
  'http://host.docker.internal:54321/functions/v1/send-push', 'send_push_url'
);
select vault.create_secret('yerel-push-sirri', 'send_push_secret');
