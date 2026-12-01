-- Faz 1: kullanıcı profilleri (ROADMAP 6).
-- Profil satırı onboarding bitince istemci tarafından eklenir; satır yoksa onboarding tamamlanmamıştır.

create type public.self_level as enum ('beginner', 'intermediate', 'advanced', 'pro');
create type public.user_role as enum ('player', 'coach', 'admin');

-- Müsaitlik biçimi: {"mon": ["morning", "evening"], "sat": ["afternoon"]}
create function public.is_valid_availability(value jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case
    when jsonb_typeof(value) is distinct from 'object' then false
    else not exists (
      select 1
      from jsonb_each(value) as entry(day, slots)
      where entry.day not in ('mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun')
        or case
          when jsonb_typeof(entry.slots) is distinct from 'array' then true
          else
            exists (
              select 1
              from jsonb_array_elements(entry.slots) as item(slot)
              where item.slot not in ('"morning"'::jsonb, '"afternoon"'::jsonb, '"evening"'::jsonb)
            )
            or (
              select count(*) <> count(distinct item.slot)
              from jsonb_array_elements(entry.slots) as item(slot)
            )
        end
    )
  end;
$$;

-- Başlangıç Elo'su (ROADMAP 7).
create function public.starting_elo(level public.self_level)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case level
    when 'beginner' then 1000
    when 'intermediate' then 1200
    when 'advanced' then 1400
    when 'pro' then 1600
  end;
$$;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null
    constraint profiles_full_name_length check (char_length(btrim(full_name)) between 2 and 60),
  -- `avatars` bucket'ındaki dosya yolu ("<id>/<dosya>.jpg"). Dış adres yazılamaz.
  avatar_url text
    constraint profiles_avatar_own_folder
    check (avatar_url ~ ('^' || id::text || '/[A-Za-z0-9_-]+\.jpg$')),
  bio text constraint profiles_bio_length check (char_length(bio) <= 280),
  -- Şimdilik yalnızca İstanbul. Liste `src/lib/districts.ts` ile aynı olmalı (testle doğrulanır).
  city text not null default 'İstanbul'
    constraint profiles_city_supported check (city = 'İstanbul'),
  district text not null
    constraint profiles_district_supported check (
      district in (
        'Adalar', 'Arnavutköy', 'Ataşehir', 'Avcılar', 'Bağcılar', 'Bahçelievler', 'Bakırköy',
        'Başakşehir', 'Bayrampaşa', 'Beşiktaş', 'Beykoz', 'Beylikdüzü', 'Beyoğlu', 'Büyükçekmece',
        'Çatalca', 'Çekmeköy', 'Esenler', 'Esenyurt', 'Eyüpsultan', 'Fatih', 'Gaziosmanpaşa',
        'Güngören', 'Kadıköy', 'Kağıthane', 'Kartal', 'Küçükçekmece', 'Maltepe', 'Pendik',
        'Sancaktepe', 'Sarıyer', 'Silivri', 'Sultanbeyli', 'Sultangazi', 'Şile', 'Şişli', 'Tuzla',
        'Ümraniye', 'Üsküdar', 'Zeytinburnu'
      )
    ),
  self_level public.self_level not null,
  elo integer not null default 1000,
  trust_score integer not null default 100
    constraint profiles_trust_score_range check (trust_score between 0 and 100),
  plays_singles boolean not null default false,
  plays_doubles boolean not null default false,
  availability jsonb not null default '{}'::jsonb
    constraint profiles_availability_valid check (public.is_valid_availability(availability)),
  role public.user_role not null default 'player',
  is_supporter boolean not null default false,
  invite_code text unique,
  invited_by uuid references public.profiles (id) on delete set null,
  expo_push_token text,
  last_active_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_plays_something check (plays_singles or plays_doubles)
);

comment on table public.profiles is 'Kullanıcı profili; onboarding tamamlanınca oluşur.';
comment on column public.profiles.avatar_url is 'avatars bucket içindeki dosya yolu.';

create index profiles_invited_by_idx on public.profiles (invited_by);

-- Sunucu kuralları: Elo seviyeden atanır, admin rolü istemciden değiştirilemez, updated_at.
create function public.profiles_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated') then
    if (tg_op = 'INSERT' and new.role = 'admin')
      or (tg_op = 'UPDATE' and new.role is distinct from old.role
        and (new.role = 'admin' or old.role = 'admin'))
    then
      raise exception 'admin role cannot be changed by the client' using errcode = '42501';
    end if;
  end if;

  if tg_op = 'INSERT' then
    new.elo := public.starting_elo(new.self_level);
  else
    -- Henüz maç yok: seviye değişince Elo da değişir. Faz 4, ilk maçtan sonrasını kapatacak.
    if new.self_level is distinct from old.self_level then
      new.elo := public.starting_elo(new.self_level);
    end if;
    new.updated_at := now();
  end if;

  return new;
end;
$$;

create trigger profiles_before_write
  before insert or update on public.profiles
  for each row execute function public.profiles_before_write();

-- Tetikleyici fonksiyonu API üzerinden çağrılmasın.
revoke execute on function public.profiles_before_write() from public, anon, authenticated;

-- Kolon bazında yetki: elo, trust_score, is_supporter, invite_code, invited_by,
-- expo_push_token ve last_active_at istemciden yazılamaz.
revoke all on table public.profiles from anon, authenticated;
grant select on table public.profiles to authenticated;
grant insert (
  id, full_name, avatar_url, bio, city, district, self_level,
  plays_singles, plays_doubles, availability, role
) on table public.profiles to authenticated;
grant update (
  full_name, avatar_url, bio, city, district, self_level,
  plays_singles, plays_doubles, availability, role
) on table public.profiles to authenticated;
grant all on table public.profiles to service_role;

alter table public.profiles enable row level security;

-- Kullanıcı yalnızca kendi profilini okur. Başkalarını görme Faz 3'te sınırlı bir görünümle açılacak.
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

-- Kullanıcı yalnızca kendi kimliğiyle profil oluşturabilir.
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check ((select auth.uid()) = id);

-- Kullanıcı yalnızca kendi profilini güncelleyebilir ve satırı başkasına devredemez.
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Silme policy'si yok: profil yalnızca hesap silinince (auth.users cascade) kalkar.
