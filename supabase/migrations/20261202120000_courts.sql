-- Faz 2: kortlar (ROADMAP 6, docs/plans/faz-2.md).
-- Doğrulanmış kortları giriş yapmış herkes okur; kullanıcılar yalnızca öneri ekler
-- (is_verified = false); düzenleme, onay ve silme admin'de.

create type public.court_surface as enum ('hard', 'clay', 'grass', 'carpet');

-- Oturumdaki kullanıcı admin mi? Profillerde herkes yalnızca kendi satırını okuduğu için
-- policy'ler başkasının rolüne bakamaz; bu fonksiyon RLS'yi aşarak yalnızca kendi rolünü okur.
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated, service_role;

create table public.courts (
  id uuid primary key default gen_random_uuid(),
  name text not null
    constraint courts_name_length check (char_length(btrim(name)) between 2 and 80),
  address text
    constraint courts_address_length check (char_length(btrim(address)) between 5 and 200),
  city text not null,
  district text not null,
  -- Türkiye'nin kabaca sınır kutusu: yanlış girilen (ör. ters yazılmış) koordinatı yakalar.
  lat double precision not null
    constraint courts_lat_turkey check (lat between 35.8 and 42.2),
  lng double precision not null
    constraint courts_lng_turkey check (lng between 25.6 and 44.9),
  -- Kulüplerde birden fazla zemin olabilir; yazılırken sıralanır ve tekrarlar atılır.
  surfaces public.court_surface[] not null
    constraint courts_surfaces_not_empty check (
      cardinality(surfaces) between 1 and 4 and array_position(surfaces, null) is null
    ),
  has_indoor boolean not null default false,
  has_outdoor boolean not null default false,
  court_count smallint
    constraint courts_court_count_range check (court_count between 1 and 99),
  -- Telefon tek biçimde saklanır: +90 ve 10 hane. Ekranda biçimlendirilir.
  phone text
    constraint courts_phone_format check (phone ~ '^\+90[0-9]{10}$'),
  website text
    constraint courts_website_format check (
      char_length(website) <= 200 and website ~ '^https://[^[:space:]]+\.[^[:space:]]+$'
    ),
  -- `court-photos` bucket'ındaki dosya yolları ("<kort id>/<dosya>.jpg"). Yalnızca admin yazar.
  photos text[] not null default '{}'
    constraint courts_photos_limit check (cardinality(photos) <= 10),
  -- Öneriyi gönderenin notu (ör. "Kulübün içinde, üye olmayan da oynayabiliyor").
  submission_note text
    constraint courts_submission_note_length check (char_length(submission_note) <= 500),
  is_verified boolean not null default false,
  submitted_by uuid default auth.uid() references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint courts_district_fkey
    foreign key (city, district) references public.districts (city, name) on update cascade,
  constraint courts_indoor_or_outdoor check (has_indoor or has_outdoor)
);

comment on table public.courts is 'Kortlar; doğrulanmamış satırlar kullanıcı önerisidir.';
comment on column public.courts.photos is 'court-photos bucket içindeki dosya yolları.';
comment on column public.courts.submission_note is 'Öneri notu; yalnızca öneriyi inceleyen admin için.';

create index courts_city_district_idx on public.courts (city, district);
create index courts_submitted_by_idx on public.courts (submitted_by) where not is_verified;

-- Sunucu kuralları: zeminleri sırala, öneri sınırı, updated_at.
create function public.courts_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  pending_count integer;
begin
  new.surfaces := array(select distinct s from unnest(new.surfaces) as s order by s);

  if tg_op = 'INSERT' then
    -- Kullanıcı başına aynı anda en fazla 5 bekleyen öneri. Aynı kullanıcının eşzamanlı
    -- isteklerinin sınırı birlikte aşmaması için kullanıcıya özel kilit alınır.
    if current_user in ('anon', 'authenticated') and not new.is_verified then
      perform pg_advisory_xact_lock(hashtextextended('courts_pending:' || new.submitted_by::text, 0));
      select count(*) into pending_count
      from public.courts
      where submitted_by = new.submitted_by and not is_verified;

      if pending_count >= 5 then
        raise exception 'too many pending court suggestions'
          using errcode = 'P0001', hint = 'pending_limit';
      end if;
    end if;
  else
    new.updated_at := now();
  end if;

  return new;
end;
$$;

create trigger courts_before_write
  before insert or update on public.courts
  for each row execute function public.courts_before_write();

revoke execute on function public.courts_before_write() from public, anon, authenticated;

-- Yetkiler: anonim erişim yok. Giriş yapan kullanıcı okur ve öneri ekler; güncelleme ve silme
-- yetkisi verilir ama policy'ler bunu yalnızca admin'e açar.
revoke all on table public.courts from anon, authenticated;
grant select, delete on table public.courts to authenticated;
grant insert (
  name, address, city, district, lat, lng, surfaces, has_indoor, has_outdoor, court_count,
  phone, website, photos, submission_note, is_verified, submitted_by
) on table public.courts to authenticated;
grant update (
  name, address, city, district, lat, lng, surfaces, has_indoor, has_outdoor, court_count,
  phone, website, photos, submission_note, is_verified
) on table public.courts to authenticated;
grant all on table public.courts to service_role;

alter table public.courts enable row level security;

-- Doğrulanmış kortları herkes görür; kullanıcı ayrıca kendi önerilerini görür; admin hepsini görür.
create policy "courts_select" on public.courts
  for select to authenticated
  using (
    is_verified
    or submitted_by = (select auth.uid())
    or (select public.is_admin())
  );

-- Kullanıcı yalnızca kendi adına, doğrulanmamış ve fotoğrafsız öneri ekler. Admin doğrudan
-- doğrulanmış kort ekleyebilir.
create policy "courts_insert_suggestion" on public.courts
  for insert to authenticated
  with check (
    (select public.is_admin())
    or (
      submitted_by = (select auth.uid())
      and not is_verified
      and cardinality(photos) = 0
    )
  );

-- Kortu yalnızca admin düzenler ve onaylar. Kullanıcı önerisini gönderdikten sonra değiştiremez.
create policy "courts_update_admin" on public.courts
  for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- Kortu ya da reddedilen öneriyi yalnızca admin siler.
create policy "courts_delete_admin" on public.courts
  for delete to authenticated
  using ((select public.is_admin()));
