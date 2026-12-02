-- Faz 3: engelleme ve şikâyet (docs/plans/faz-3.md, karar 10–11; App Store kuralı 1.2).

-- Engelleme -------------------------------------------------------------------

create table public.blocks (
  blocker_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  constraint blocks_not_self check (blocker_id <> blocked_id)
);

comment on table public.blocks is 'Kullanıcının engelledikleri; etkisi iki yönlüdür.';

create index blocks_blocked_idx on public.blocks (blocked_id);

-- Oturumdaki kullanıcı ile `other` arasında, herhangi bir yönde engel var mı?
-- Karşı tarafın koyduğu engel RLS yüzünden görünmez; bu fonksiyon yalnızca kendi ilişkini
-- söyler (rastgele iki kişi hakkında soru sorulamaz).
create function public.is_blocked_with(other uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.blocks
    where (blocker_id = (select auth.uid()) and blocked_id = other)
       or (blocker_id = other and blocked_id = (select auth.uid()))
  );
$$;

revoke execute on function public.is_blocked_with(uuid) from public, anon;
grant execute on function public.is_blocked_with(uuid) to authenticated, service_role;

revoke all on table public.blocks from anon, authenticated;
grant select, delete on table public.blocks to authenticated;
grant insert (blocker_id, blocked_id) on table public.blocks to authenticated;
grant all on table public.blocks to service_role;

alter table public.blocks enable row level security;

-- Kullanıcı yalnızca kendi koyduğu engelleri görür (kimin onu engellediğini göremez).
create policy "blocks_select_own" on public.blocks
  for select to authenticated
  using (blocker_id = (select auth.uid()));

-- Kullanıcı yalnızca kendi adına engel koyar.
create policy "blocks_insert_own" on public.blocks
  for insert to authenticated
  with check (blocker_id = (select auth.uid()));

-- Kullanıcı kendi koyduğu engeli kaldırır.
create policy "blocks_delete_own" on public.blocks
  for delete to authenticated
  using (blocker_id = (select auth.uid()));

-- Engellenen ve engelleyen birbirinin profilini göremez. Kendi profilin her zaman görünür.
drop policy "profiles_select_authenticated" on public.profiles;

create policy "profiles_select_visible" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()) or not public.is_blocked_with(id));

-- Ayarlar > Engellenenler: engellenen kişinin profili RLS yüzünden görünmez. Bu fonksiyon
-- yalnızca kendi koyduğun engellerin ad ve fotoğrafını döner (başka alan yok).
create function public.my_blocked_users()
returns table (user_id uuid, full_name text, avatar_url text, blocked_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select p.id, p.full_name, p.avatar_url, b.created_at
  from public.blocks b
  join public.profiles p on p.id = b.blocked_id
  where b.blocker_id = (select auth.uid())
  order by b.created_at desc;
$$;

revoke execute on function public.my_blocked_users() from public, anon;
grant execute on function public.my_blocked_users() to authenticated;

-- Şikâyet ---------------------------------------------------------------------

create type public.report_target as enum (
  'user', 'coach', 'listing', 'message', 'review', 'article', 'question'
);
create type public.report_reason as enum (
  'harassment', 'fake_profile', 'no_show', 'inappropriate_photo', 'spam', 'other'
);
create type public.report_status as enum ('open', 'reviewed', 'actioned', 'dismissed');

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid default auth.uid() references public.profiles (id) on delete set null,
  target_type public.report_target not null,
  target_id uuid not null,
  reason public.report_reason not null,
  details text
    constraint reports_details_length check (char_length(details) <= 500),
  status public.report_status not null default 'open',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- "Diğer" seçilince ne olduğu yazılmalı.
  constraint reports_other_needs_details
    check (reason <> 'other' or char_length(btrim(coalesce(details, ''))) >= 5)
);

comment on table public.reports is 'Kullanıcı şikâyetleri; admin Faz 6 ekranında inceler.';

-- Aynı kişi aynı şeyi, açık şikâyeti dururken tekrar şikâyet edemez.
create unique index reports_open_unique
  on public.reports (reporter_id, target_type, target_id)
  where status = 'open';
create index reports_status_idx on public.reports (status, created_at);

-- Şikâyet edilen şey gerçek olmalı: kullanıcı var mı, mesaj şikâyet edenin üyesi olduğu
-- bir sohbette mi? Engel konmuş olsa da şikâyet edilebilsin diye RLS'den bağımsız bakar;
-- yalnızca evet/hayır döner, içerik göstermez.
create function public.report_target_exists(kind public.report_target, target uuid)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if kind = 'user' then
    return target <> (select auth.uid())
      and exists (select 1 from public.profiles where id = target);
  elsif kind = 'message' then
    return exists (
      select 1 from public.messages m
      join public.conversation_members cm on cm.conversation_id = m.conversation_id
      where m.id = target
        and cm.user_id = (select auth.uid())
        and m.sender_id is distinct from (select auth.uid())
        and not m.is_system
    );
  end if;
  -- Diğer türler ilgili fazlarda açılacak.
  return false;
end;
$$;

revoke execute on function public.report_target_exists(public.report_target, uuid) from public, anon;
grant execute on function public.report_target_exists(public.report_target, uuid) to authenticated;

create function public.reports_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' and current_user in ('anon', 'authenticated')
    and not public.report_target_exists(new.target_type, new.target_id) then
    raise exception 'report target not found' using errcode = 'P0002';
  end if;
  if tg_op = 'UPDATE' then
    new.updated_at := now();
  end if;
  return new;
end;
$$;

create trigger reports_before_write
  before insert or update on public.reports
  for each row execute function public.reports_before_write();

revoke execute on function public.reports_before_write() from public, anon, authenticated;

revoke all on table public.reports from anon, authenticated;
grant select on table public.reports to authenticated;
grant insert (reporter_id, target_type, target_id, reason, details) on table public.reports to authenticated;
grant update (status) on table public.reports to authenticated;
grant all on table public.reports to service_role;

alter table public.reports enable row level security;

-- Kullanıcı kendi şikâyetlerini görür; admin hepsini görür.
create policy "reports_select_own_or_admin" on public.reports
  for select to authenticated
  using (reporter_id = (select auth.uid()) or (select public.is_admin()));

-- Kullanıcı yalnızca kendi adına şikâyet eder.
create policy "reports_insert_own" on public.reports
  for insert to authenticated
  with check (reporter_id = (select auth.uid()));

-- Durumu yalnızca admin değiştirir (Faz 6 ekranı).
create policy "reports_update_admin" on public.reports
  for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- Silme policy'si yok: şikâyet kaydı kanıttır.
