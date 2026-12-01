-- Faz 1: şehir ve ilçe listesi. İstanbul, Ankara, İzmir, Antalya ve Bursa.
-- Yeni şehir eklemek için yeni bir migration ile satır eklemek yeterli; uygulama listeyi buradan okur.

create table public.districts (
  id uuid primary key default gen_random_uuid(),
  city text not null constraint districts_city_length check (char_length(city) between 2 and 40),
  name text not null constraint districts_name_length check (char_length(name) between 2 and 60),
  created_at timestamptz not null default now(),
  constraint districts_city_name_unique unique (city, name)
);

comment on table public.districts is 'Desteklenen şehirler ve ilçeleri; yalnızca migration ile değişir.';

-- İstanbul (39)
insert into public.districts (city, name) values
  ('İstanbul', 'Adalar'),
  ('İstanbul', 'Arnavutköy'),
  ('İstanbul', 'Ataşehir'),
  ('İstanbul', 'Avcılar'),
  ('İstanbul', 'Bağcılar'),
  ('İstanbul', 'Bahçelievler'),
  ('İstanbul', 'Bakırköy'),
  ('İstanbul', 'Başakşehir'),
  ('İstanbul', 'Bayrampaşa'),
  ('İstanbul', 'Beşiktaş'),
  ('İstanbul', 'Beykoz'),
  ('İstanbul', 'Beylikdüzü'),
  ('İstanbul', 'Beyoğlu'),
  ('İstanbul', 'Büyükçekmece'),
  ('İstanbul', 'Çatalca'),
  ('İstanbul', 'Çekmeköy'),
  ('İstanbul', 'Esenler'),
  ('İstanbul', 'Esenyurt'),
  ('İstanbul', 'Eyüpsultan'),
  ('İstanbul', 'Fatih'),
  ('İstanbul', 'Gaziosmanpaşa'),
  ('İstanbul', 'Güngören'),
  ('İstanbul', 'Kadıköy'),
  ('İstanbul', 'Kağıthane'),
  ('İstanbul', 'Kartal'),
  ('İstanbul', 'Küçükçekmece'),
  ('İstanbul', 'Maltepe'),
  ('İstanbul', 'Pendik'),
  ('İstanbul', 'Sancaktepe'),
  ('İstanbul', 'Sarıyer'),
  ('İstanbul', 'Silivri'),
  ('İstanbul', 'Sultanbeyli'),
  ('İstanbul', 'Sultangazi'),
  ('İstanbul', 'Şile'),
  ('İstanbul', 'Şişli'),
  ('İstanbul', 'Tuzla'),
  ('İstanbul', 'Ümraniye'),
  ('İstanbul', 'Üsküdar'),
  ('İstanbul', 'Zeytinburnu');

-- Ankara (25)
insert into public.districts (city, name) values
  ('Ankara', 'Akyurt'),
  ('Ankara', 'Altındağ'),
  ('Ankara', 'Ayaş'),
  ('Ankara', 'Bala'),
  ('Ankara', 'Beypazarı'),
  ('Ankara', 'Çamlıdere'),
  ('Ankara', 'Çankaya'),
  ('Ankara', 'Çubuk'),
  ('Ankara', 'Elmadağ'),
  ('Ankara', 'Etimesgut'),
  ('Ankara', 'Evren'),
  ('Ankara', 'Gölbaşı'),
  ('Ankara', 'Güdül'),
  ('Ankara', 'Haymana'),
  ('Ankara', 'Kahramankazan'),
  ('Ankara', 'Kalecik'),
  ('Ankara', 'Keçiören'),
  ('Ankara', 'Kızılcahamam'),
  ('Ankara', 'Mamak'),
  ('Ankara', 'Nallıhan'),
  ('Ankara', 'Polatlı'),
  ('Ankara', 'Pursaklar'),
  ('Ankara', 'Sincan'),
  ('Ankara', 'Şereflikoçhisar'),
  ('Ankara', 'Yenimahalle');

-- İzmir (30)
insert into public.districts (city, name) values
  ('İzmir', 'Aliağa'),
  ('İzmir', 'Balçova'),
  ('İzmir', 'Bayındır'),
  ('İzmir', 'Bayraklı'),
  ('İzmir', 'Bergama'),
  ('İzmir', 'Beydağ'),
  ('İzmir', 'Bornova'),
  ('İzmir', 'Buca'),
  ('İzmir', 'Çeşme'),
  ('İzmir', 'Çiğli'),
  ('İzmir', 'Dikili'),
  ('İzmir', 'Foça'),
  ('İzmir', 'Gaziemir'),
  ('İzmir', 'Güzelbahçe'),
  ('İzmir', 'Karabağlar'),
  ('İzmir', 'Karaburun'),
  ('İzmir', 'Karşıyaka'),
  ('İzmir', 'Kemalpaşa'),
  ('İzmir', 'Kınık'),
  ('İzmir', 'Kiraz'),
  ('İzmir', 'Konak'),
  ('İzmir', 'Menderes'),
  ('İzmir', 'Menemen'),
  ('İzmir', 'Narlıdere'),
  ('İzmir', 'Ödemiş'),
  ('İzmir', 'Seferihisar'),
  ('İzmir', 'Selçuk'),
  ('İzmir', 'Tire'),
  ('İzmir', 'Torbalı'),
  ('İzmir', 'Urla');

-- Antalya (19)
insert into public.districts (city, name) values
  ('Antalya', 'Akseki'),
  ('Antalya', 'Aksu'),
  ('Antalya', 'Alanya'),
  ('Antalya', 'Demre'),
  ('Antalya', 'Döşemealtı'),
  ('Antalya', 'Elmalı'),
  ('Antalya', 'Finike'),
  ('Antalya', 'Gazipaşa'),
  ('Antalya', 'Gündoğmuş'),
  ('Antalya', 'İbradı'),
  ('Antalya', 'Kaş'),
  ('Antalya', 'Kemer'),
  ('Antalya', 'Kepez'),
  ('Antalya', 'Konyaaltı'),
  ('Antalya', 'Korkuteli'),
  ('Antalya', 'Kumluca'),
  ('Antalya', 'Manavgat'),
  ('Antalya', 'Muratpaşa'),
  ('Antalya', 'Serik');

-- Bursa (17)
insert into public.districts (city, name) values
  ('Bursa', 'Büyükorhan'),
  ('Bursa', 'Gemlik'),
  ('Bursa', 'Gürsu'),
  ('Bursa', 'Harmancık'),
  ('Bursa', 'İnegöl'),
  ('Bursa', 'İznik'),
  ('Bursa', 'Karacabey'),
  ('Bursa', 'Keles'),
  ('Bursa', 'Kestel'),
  ('Bursa', 'Mudanya'),
  ('Bursa', 'Mustafakemalpaşa'),
  ('Bursa', 'Nilüfer'),
  ('Bursa', 'Orhaneli'),
  ('Bursa', 'Orhangazi'),
  ('Bursa', 'Osmangazi'),
  ('Bursa', 'Yenişehir'),
  ('Bursa', 'Yıldırım');

-- Giriş yapmış kullanıcı listeyi okur; istemci hiçbir şey yazamaz.
revoke all on table public.districts from anon, authenticated;
grant select on table public.districts to authenticated;
grant all on table public.districts to service_role;

alter table public.districts enable row level security;

-- Liste herkese aynı: oturum açan her kullanıcı tüm satırları okuyabilir.
create policy "districts_select_authenticated" on public.districts
  for select to authenticated
  using (true);

-- Profildeki şehir ve ilçe çifti bu listede olmalı (önceki İstanbul'a özel kısıtların yerine).
alter table public.profiles
  drop constraint profiles_city_supported,
  drop constraint profiles_district_supported,
  alter column city drop default,
  add constraint profiles_district_fkey
    foreign key (city, district) references public.districts (city, name) on update cascade;

create index profiles_city_district_idx on public.profiles (city, district);
