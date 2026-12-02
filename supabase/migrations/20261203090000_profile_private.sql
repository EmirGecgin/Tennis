-- Faz 3: profil gizliliği (docs/plans/faz-3.md, karar 1–2).
-- RLS satır bazında çalışır; başkalarının profili açılınca satırdaki her kolon görünür.
-- Bu yüzden yalnızca sahibine ait alanlar ayrı tabloya taşınır, `profiles` herkese açık kart olur.

create table public.profile_private (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  invite_code text unique,
  invited_by uuid references public.profiles (id) on delete set null,
  -- Telefona bildirim adresi: ele geçiren, kullanıcıya uygulama adına bildirim atabilir.
  expo_push_token text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profile_private is 'Profilin yalnızca sahibine ait alanları; sunucu yazar.';

create index profile_private_invited_by_idx on public.profile_private (invited_by);

-- Var olan değerler taşınır (Faz 3 başında hepsi boştu).
insert into public.profile_private (user_id, invite_code, invited_by, expo_push_token)
select id, invite_code, invited_by, expo_push_token
from public.profiles
where invite_code is not null or invited_by is not null or expo_push_token is not null;

alter table public.profiles
  drop column invite_code,
  drop column invited_by,
  drop column expo_push_token;

-- Kullanıcı yalnızca kendi satırını okur; yazma yalnızca sunucu fonksiyonlarında (Faz 6).
revoke all on table public.profile_private from anon, authenticated;
grant select on table public.profile_private to authenticated;
grant all on table public.profile_private to service_role;

alter table public.profile_private enable row level security;

-- Kullanıcı yalnızca kendi gizli alanlarını görür.
create policy "profile_private_select_own" on public.profile_private
  for select to authenticated
  using ((select auth.uid()) = user_id);

-- Başkalarının profili artık görünür (Keşfet, teklif, sohbet). Engelleme koşulu
-- `blocks` tablosu eklenince bu policy'ye eklenir.
drop policy "profiles_select_own" on public.profiles;

-- Giriş yapan herkes profil kartlarını okur; düzenleme yine yalnızca sahibinde.
create policy "profiles_select_authenticated" on public.profiles
  for select to authenticated
  using (true);

-- Son aktiflik kaba tutulur: tam saat yerine İstanbul'a göre gün başı. Böylece
-- "bugün / bu hafta aktif" gösterilir, kişinin uygulamayı hangi saatte açtığı görünmez.
create function public.touch_last_active()
returns void
language sql
security definer
set search_path = ''
as $$
  update public.profiles
  set last_active_at = date_trunc('day', now(), 'Europe/Istanbul')
  where id = (select auth.uid())
    and last_active_at is distinct from date_trunc('day', now(), 'Europe/Istanbul');
$$;

revoke execute on function public.touch_last_active() from public, anon;
grant execute on function public.touch_last_active() to authenticated;
