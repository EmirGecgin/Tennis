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
