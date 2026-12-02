-- Faz 3: maç teklifleri ve açık ilanlar (docs/plans/faz-3.md, karar 5, 6, 8).
-- İstemci yalnızca teklif ekler; kabul, ret ve iptal `respond_to_match_request()` ile yapılır
-- (sohbet tablolarından sonra, bir sonraki migration'da).

create type public.match_request_type as enum ('singles', 'doubles_fourth', 'practice');
create type public.match_request_status as enum (
  'pending', 'accepted', 'declined', 'cancelled', 'expired'
);

create table public.match_requests (
  id uuid primary key default gen_random_uuid(),
  from_user uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  -- Boşsa açık ilan: şehirdeki uygun herkes görür, ilk kabul eden alır.
  to_user uuid references public.profiles (id) on delete cascade,
  type public.match_request_type not null,
  -- 1–3 somut saat; yazılırken sıralanır.
  proposed_times timestamptz[] not null
    constraint match_requests_times_count check (
      cardinality(proposed_times) between 1 and 3
      and array_position(proposed_times, null) is null
    ),
  court_id uuid references public.courts (id) on delete set null,
  message text
    constraint match_requests_message_length check (char_length(message) <= 280),
  status public.match_request_status not null default 'pending',
  -- Açık ilanın seviye aralığı; boşsa sınır yok.
  level_min public.self_level,
  level_max public.self_level,
  -- İlanın yeri: varsayılan gönderenin şehri. İlçe isteğe bağlı.
  city text not null,
  district text,
  accepted_time timestamptz,
  accepted_by uuid references public.profiles (id) on delete set null,
  responded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint match_requests_not_self check (to_user is null or to_user <> from_user),
  constraint match_requests_level_range
    check (level_min is null or level_max is null or level_min <= level_max),
  constraint match_requests_accepted_time
    check (status <> 'accepted' or accepted_time is not null),
  constraint match_requests_district_fkey
    foreign key (city, district) references public.districts (city, name) on update cascade
);

comment on table public.match_requests is 'Maç teklifleri; to_user boşsa açık ilan.';

-- Aynı kişiye aynı anda yalnızca bir bekleyen teklif.
create unique index match_requests_pending_pair
  on public.match_requests (from_user, to_user)
  where status = 'pending' and to_user is not null;
create index match_requests_to_user_idx on public.match_requests (to_user, status);
create index match_requests_from_user_idx on public.match_requests (from_user, status);
create index match_requests_open_idx on public.match_requests (city, status) where to_user is null;

/** Kullanıcı başına bekleyen giden teklif sınırı. */
create function public.match_request_pending_limit()
returns integer
language sql
immutable
set search_path = ''
as $$ select 10 $$;

-- Sunucu kuralları: yalnızca bekleyen teklif eklenir; saatler gelecekte ve 30 gün içinde;
-- engelli kişiye teklif yok; şehir listede; bekleyen teklif sınırı.
create function public.match_requests_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  pending_count integer;
begin
  if tg_op = 'UPDATE' then
    new.updated_at := now();
    return new;
  end if;

  new.proposed_times := array(select distinct t from unnest(new.proposed_times) as t order by t);

  if current_user in ('anon', 'authenticated') then
    if exists (
      select 1 from unnest(new.proposed_times) as t
      where t <= now() or t > now() + interval '30 days'
    ) then
      raise exception 'proposed times must be in the next 30 days'
        using errcode = '23514', hint = 'invalid_times';
    end if;

    if new.to_user is not null and public.is_blocked_with(new.to_user) then
      raise exception 'cannot send a request to this user' using errcode = '42501';
    end if;

    if not exists (select 1 from public.districts where city = new.city) then
      raise exception 'unsupported city' using errcode = '23503';
    end if;

    -- Aynı kullanıcının eşzamanlı istekleri sınırı birlikte aşmasın.
    perform pg_advisory_xact_lock(hashtextextended('match_requests:' || new.from_user::text, 0));
    select count(*) into pending_count
    from public.match_requests
    where from_user = new.from_user and status = 'pending';
    if pending_count >= public.match_request_pending_limit() then
      raise exception 'too many pending match requests'
        using errcode = 'P0001', hint = 'pending_limit';
    end if;
  end if;

  return new;
end;
$$;

create trigger match_requests_before_write
  before insert or update on public.match_requests
  for each row execute function public.match_requests_before_write();

revoke execute on function public.match_requests_before_write() from public, anon, authenticated;

-- İstemci yalnızca bekleyen teklif ekler; durum alanlarını yazamaz.
revoke all on table public.match_requests from anon, authenticated;
grant select on table public.match_requests to authenticated;
grant insert (
  from_user, to_user, type, proposed_times, court_id, message, level_min, level_max, city, district
) on table public.match_requests to authenticated;
grant all on table public.match_requests to service_role;

alter table public.match_requests enable row level security;

-- Oturumdaki kullanıcı bu açık ilanı görebilir mi: aynı şehir, seviye aralıkta, engel yok.
create function public.can_see_open_request(request public.match_requests)
returns boolean
language sql
stable
set search_path = ''
as $$
  select request.to_user is null
    and request.status = 'pending'
    and request.from_user <> (select auth.uid())
    and not public.is_blocked_with(request.from_user)
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid())
        and p.city = request.city
        and (request.level_min is null or p.self_level >= request.level_min)
        and (request.level_max is null or p.self_level <= request.level_max)
    );
$$;

revoke execute on function public.can_see_open_request(public.match_requests) from public, anon;
grant execute on function public.can_see_open_request(public.match_requests) to authenticated;

-- Teklifi gönderen, alan ve açık ilanı kabul eden görür; bekleyen açık ilanı şehirdeki
-- uygun oyuncular görür.
create policy "match_requests_select" on public.match_requests
  for select to authenticated
  using (
    from_user = (select auth.uid())
    or to_user = (select auth.uid())
    or accepted_by = (select auth.uid())
    or public.can_see_open_request(match_requests)
  );

-- Kullanıcı yalnızca kendi adına teklif gönderir.
create policy "match_requests_insert_own" on public.match_requests
  for insert to authenticated
  with check (from_user = (select auth.uid()));

-- Güncelleme ve silme policy'si yok: durum yalnızca fonksiyonla değişir, kayıt silinmez.

-- Süre dolması: önerilen saatlerin hepsi geçen bekleyen teklifler kapanır.
create function public.expire_match_requests()
returns integer
language sql
security definer
set search_path = ''
as $$
  with expired as (
    update public.match_requests
    set status = 'expired', responded_at = now()
    where status = 'pending'
      and (select max(t) from unnest(proposed_times) as t) <= now()
    returning 1
  )
  select count(*)::integer from expired;
$$;

revoke execute on function public.expire_match_requests() from public, anon, authenticated;

create extension if not exists pg_cron;

-- Saatte bir, dakika 7'de (yoğun saat başlarından kaçmak için).
select cron.schedule(
  'expire-match-requests',
  '7 * * * *',
  $$select public.expire_match_requests()$$
);
