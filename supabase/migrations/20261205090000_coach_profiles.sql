-- Faz 5: hoca profilleri, galeri ve belge bucket'ları, doğrulama, profil görüntülenmesi
-- (docs/plans/faz-5.md, karar 1–4, 8, 9).

create type public.coach_verification_status as enum ('none', 'pending', 'verified', 'rejected');

-- Sertifika listesi: [{"name": "TTF 2. Kademe", "issuer": "TTF", "year": 2019}], en fazla 10.
create function public.is_valid_certifications(value jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select jsonb_typeof(value) = 'array'
    and jsonb_array_length(value) <= 10
    and not exists (
      select 1 from jsonb_array_elements(value) as item(cert)
      where jsonb_typeof(item.cert) <> 'object'
        or exists (
          select 1 from jsonb_object_keys(item.cert) as k where k not in ('name', 'issuer', 'year')
        )
        or jsonb_typeof(item.cert -> 'name') is distinct from 'string'
        or char_length(btrim(item.cert ->> 'name')) not between 2 and 80
        or (item.cert ? 'issuer' and (
          jsonb_typeof(item.cert -> 'issuer') <> 'string'
          or char_length(item.cert ->> 'issuer') > 80
        ))
        or (item.cert ? 'year' and (
          jsonb_typeof(item.cert -> 'year') <> 'number'
          or (item.cert ->> 'year') !~ '^(19[5-9][0-9]|20[0-9][0-9])$'
        ))
    );
$$;

-- Galeri yolları: en fazla 6, hepsi "<hoca id>/<dosya>.jpg" (`coach-gallery` bucket'ı).
create function public.is_valid_coach_gallery(owner uuid, paths text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
  select cardinality(paths) <= 6
    and array_position(paths, null) is null
    and not exists (
      select 1 from unnest(paths) as p where p !~ ('^' || owner::text || '/[A-Za-z0-9_-]+\.jpg$')
    )
    and (select count(distinct p) from unnest(paths) as p) = cardinality(paths);
$$;

create table public.coach_profiles (
  user_id uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  headline text not null
    constraint coach_profiles_headline_length check (char_length(btrim(headline)) between 10 and 80),
  description text not null
    constraint coach_profiles_description_length
    check (char_length(btrim(description)) between 40 and 1500),
  -- Saatlik (60 dk) ders ücreti, TL (karar 2). Tek fiyat: min = max.
  price_min integer not null
    constraint coach_profiles_price_min_range check (price_min between 100 and 20000),
  price_max integer not null
    constraint coach_profiles_price_max_range check (price_max between 100 and 20000),
  -- Hocanın şehrindeki ilçeler (tetikleyici `districts` tablosundan denetler).
  districts text[] not null
    constraint coach_profiles_districts_count check (
      cardinality(districts) between 1 and 10 and array_position(districts, null) is null
    ),
  certifications jsonb not null default '[]'::jsonb
    constraint coach_profiles_certifications_valid
    check (public.is_valid_certifications(certifications)),
  gallery text[] not null default '{}'
    constraint coach_profiles_gallery_valid check (public.is_valid_coach_gallery(user_id, gallery)),
  verification_status public.coach_verification_status not null default 'none',
  -- Ret nedeni; hoca görür.
  verification_note text
    constraint coach_profiles_verification_note_length check (char_length(verification_note) <= 300),
  verification_requested_at timestamptz,
  verified_at timestamptz,
  -- Profil tamamlanınca listelenir (karar 4); hoca kendini gizleyebilir.
  is_listed boolean not null default true,
  -- Ücretli dönemde (Faz 7) abonelik bitişi; `monetization_enabled` kapalıyken boş (süresiz).
  listed_until timestamptz,
  is_featured_until timestamptz,
  is_founding_coach boolean not null default false,
  rating_avg numeric(3, 2) not null default 0,
  rating_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint coach_profiles_price_order check (price_min <= price_max)
);

comment on table public.coach_profiles is 'Hoca ilanı; satırı yalnızca rolü hoca olan kullanıcı kendisi için açar.';

create index coach_profiles_listed_idx on public.coach_profiles (is_listed);

-- Sunucu kuralları: yalnızca hoca rolü, ilçeler hocanın şehrinden ve tekrarsız, updated_at.
create function public.coach_profiles_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  owner public.profiles;
begin
  select * into owner from public.profiles where id = new.user_id;
  if current_user in ('anon', 'authenticated') and (owner.id is null or owner.role <> 'coach') then
    raise exception 'only coaches can have a coach profile'
      using errcode = '42501', hint = 'not_coach';
  end if;

  new.districts := array(select distinct d from unnest(new.districts) as d order by d);
  if exists (
    select 1 from unnest(new.districts) as d
    where not exists (
      select 1 from public.districts x where x.city = owner.city and x.name = d
    )
  ) then
    raise exception 'districts must be in the coach''s city'
      using errcode = '23514', hint = 'invalid_districts';
  end if;

  new.headline := btrim(new.headline);
  new.description := btrim(new.description);
  if tg_op = 'UPDATE' then
    new.updated_at := now();
  end if;
  return new;
end;
$$;

create trigger coach_profiles_before_write
  before insert or update on public.coach_profiles
  for each row execute function public.coach_profiles_before_write();

revoke execute on function public.coach_profiles_before_write() from public, anon, authenticated;

-- Kolon yetkisi: doğrulama, puan, öne çıkarma, abonelik ve kurucu hoca alanları istemciden
-- yazılamaz (fonksiyonlar, tetikleyiciler ve Faz 7 webhook'u yazar).
revoke all on table public.coach_profiles from anon, authenticated;
grant select on table public.coach_profiles to authenticated;
grant insert (
  user_id, headline, description, price_min, price_max, districts, certifications, gallery, is_listed
) on table public.coach_profiles to authenticated;
grant update (
  headline, description, price_min, price_max, districts, certifications, gallery, is_listed
) on table public.coach_profiles to authenticated;
grant all on table public.coach_profiles to service_role;

alter table public.coach_profiles enable row level security;

-- Hoca kendi satırını her zaman görür; başkaları yalnızca listelenen, rolü hâlâ hoca olan
-- ve aralarında engel olmayan hocaları görür.
create policy "coach_profiles_select" on public.coach_profiles
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or (
      is_listed
      and not public.is_blocked_with(user_id)
      and exists (select 1 from public.profiles p where p.id = user_id and p.role = 'coach')
    )
  );

-- Kullanıcı yalnızca kendi adına hoca profili açar (rol kontrolü tetikleyicide).
create policy "coach_profiles_insert_own" on public.coach_profiles
  for insert to authenticated
  with check (user_id = (select auth.uid()));

-- Kullanıcı yalnızca kendi hoca profilini düzenler.
create policy "coach_profiles_update_own" on public.coach_profiles
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Silme policy'si yok: hoca listeden kendini gizler; satır hesapla birlikte silinir.

-- Bucket'lar --------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('coach-gallery', 'coach-gallery', true, 1048576, array['image/jpeg']),
  ('coach-docs', 'coach-docs', false, 2097152, array['image/jpeg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Galeri: herkese açık okunur (bucket public); sahibi kendi klasörünü listeler, yükler, siler.
create policy "coach_gallery_select_own" on storage.objects
  for select to authenticated
  using (bucket_id = 'coach-gallery' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "coach_gallery_insert_own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'coach-gallery'
    and name ~ ('^' || (select auth.uid())::text || '/[A-Za-z0-9_-]+\.jpg$')
  );

create policy "coach_gallery_delete_own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'coach-gallery' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Doğrulama belgeleri gizli (kişisel veri): yalnızca sahibi ve admin okur.
create policy "coach_docs_select_own_or_admin" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'coach-docs'
    and ((storage.foldername(name))[1] = (select auth.uid())::text or public.is_admin())
  );

create policy "coach_docs_insert_own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'coach-docs'
    and name ~ ('^' || (select auth.uid())::text || '/[A-Za-z0-9_-]+\.jpg$')
  );

-- Doğrulama beklerken belge silinemez (incelenen belge değişmesin).
create policy "coach_docs_delete_own" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'coach-docs'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and not exists (
      select 1 from public.coach_profiles c
      where c.user_id = (select auth.uid()) and c.verification_status = 'pending'
    )
  );

-- Doğrulama (karar 3) -------------------------------------------------------------

/** Doğrulama talebinde en fazla belge sayısı. */
create function public.coach_doc_limit()
returns integer
language sql
immutable
set search_path = ''
as $$ select 5 $$;

-- Hoca doğrulama ister: en az bir belge yüklemiş olmalı; zaten bekliyor ya da doğrulanmışsa olmaz.
create function public.request_coach_verification()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  coach public.coach_profiles;
  docs integer;
begin
  select * into coach from public.coach_profiles where user_id = me for update;
  if not found then
    raise exception 'create your coach profile first' using errcode = 'P0002', hint = 'no_profile';
  end if;
  if coach.verification_status = 'pending' then
    raise exception 'verification already requested' using errcode = 'P0001', hint = 'already_pending';
  end if;
  if coach.verification_status = 'verified' then
    raise exception 'already verified' using errcode = 'P0001', hint = 'already_verified';
  end if;

  select count(*) into docs from storage.objects
  where bucket_id = 'coach-docs' and (storage.foldername(name))[1] = me::text;
  if docs = 0 then
    raise exception 'upload at least one document' using errcode = 'P0001', hint = 'no_documents';
  end if;
  if docs > public.coach_doc_limit() then
    raise exception 'too many documents' using errcode = 'P0001', hint = 'too_many_documents';
  end if;

  update public.coach_profiles
  set verification_status = 'pending', verification_requested_at = now(), verification_note = null
  where user_id = me;
end;
$$;

revoke execute on function public.request_coach_verification() from public, anon;
grant execute on function public.request_coach_verification() to authenticated;

-- Admin bekleyen talebi onaylar ya da reddeder (admin ekranı Faz 6'da; o zamana kadar SQL).
create function public.review_coach_verification(coach uuid, approve boolean, note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- security definer içinde current_user hep sahiptir; çağıranı JWT'den ayırt et. Oturumsuz
  -- çağrı (SQL konsolu) ve servis anahtarı da kabul edilir; anon'a yetki zaten kapalı.
  if not (
    public.is_admin()
    or (select auth.uid()) is null
    or coalesce((select auth.role()), '') = 'service_role'
  ) then
    raise exception 'admins only' using errcode = '42501';
  end if;
  update public.coach_profiles
  set verification_status = case when approve then 'verified' else 'rejected' end::public.coach_verification_status,
      verified_at = case when approve then now() end,
      verification_note = case when approve then null else nullif(btrim(note), '') end
  where user_id = coach and verification_status = 'pending';
  if not found then
    raise exception 'no pending verification' using errcode = 'P0001', hint = 'not_pending';
  end if;
end;
$$;

revoke execute on function public.review_coach_verification(uuid, boolean, text) from public, anon;
grant execute on function public.review_coach_verification(uuid, boolean, text) to authenticated, service_role;

-- Profil görüntülenmesi (karar 8) ---------------------------------------------------

-- Kişi başına günde bir; kimin baktığı kimseye gösterilmez.
create table public.coach_profile_views (
  coach_id uuid not null references public.coach_profiles (user_id) on delete cascade,
  viewer_id uuid not null references public.profiles (id) on delete cascade,
  day date not null default (now() at time zone 'Europe/Istanbul')::date,
  primary key (coach_id, viewer_id, day)
);

comment on table public.coach_profile_views is 'Hoca profili görüntülenmeleri (kişi/gün); yalnızca sayı olarak okunur.';

create index coach_profile_views_day_idx on public.coach_profile_views (coach_id, day);

revoke all on table public.coach_profile_views from anon, authenticated;
grant all on table public.coach_profile_views to service_role;
alter table public.coach_profile_views enable row level security;
-- Policy yok: istemci okuyamaz ve yazamaz; fonksiyonlar kullanır.

create function public.record_coach_view(coach uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.coach_profile_views (coach_id, viewer_id)
  select c.user_id, (select auth.uid())
  from public.coach_profiles c
  where c.user_id = coach
    and c.user_id <> (select auth.uid())
    and c.is_listed
    and not public.is_blocked_with(c.user_id)
  on conflict do nothing;
$$;

revoke execute on function public.record_coach_view(uuid) from public, anon;
grant execute on function public.record_coach_view(uuid) to authenticated;
