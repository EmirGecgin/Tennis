-- Faz 6A adım 1: bildirimler (docs/plans/faz-6.md, karar 2–4).
-- Bildirimler veritabanı tetikleyicileriyle oluşur: kural tek yerde, istemci sahte bildirim
-- üretemez. Push gönderimini `send-push` Edge Function'ı yapar; tetikleyici onu pg_net ile
-- dürter (adres ve paylaşılan sır vault'ta; yoksa satır `pending` kalır, zamanlanmış görev
-- yeniden dener).

create extension if not exists pg_net;

-- Telefon adresleri ------------------------------------------------------------

-- Tek kullanıcı birden çok telefon kullanabilir; eski tekil alan kaldırılır (hiç dolmadı).
alter table public.profile_private drop column expo_push_token;

create table public.push_tokens (
  token text primary key
    constraint push_tokens_format check (token ~ '^(Exponent|Expo)PushToken\[[A-Za-z0-9_-]+\]$'),
  user_id uuid not null references public.profiles (id) on delete cascade,
  platform text not null constraint push_tokens_platform check (platform in ('ios', 'android')),
  updated_at timestamptz not null default now()
);

comment on table public.push_tokens is 'Expo push adresleri; yalnızca sunucu okur.';

create index push_tokens_user_idx on public.push_tokens (user_id);

revoke all on table public.push_tokens from anon, authenticated;
grant all on table public.push_tokens to service_role;
alter table public.push_tokens enable row level security;
-- Policy yok: istemci yalnızca aşağıdaki fonksiyonlarla yazar, hiç okumaz.

-- Aynı telefon başka hesaba geçtiyse adres yeni hesaba taşınır.
create function public.register_push_token(token text, platform text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  insert into public.push_tokens (token, user_id, platform)
  values (register_push_token.token, me, register_push_token.platform)
  on conflict on constraint push_tokens_pkey do update
    set user_id = excluded.user_id, platform = excluded.platform, updated_at = now();
end;
$$;

-- Çıkışta: yalnızca kendi adresini siler.
create function public.unregister_push_token(token text)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.push_tokens
  where push_tokens.token = unregister_push_token.token and user_id = (select auth.uid());
$$;

revoke execute on function public.register_push_token(text, text) from public, anon;
revoke execute on function public.unregister_push_token(text) from public, anon;
grant execute on function public.register_push_token(text, text) to authenticated;
grant execute on function public.unregister_push_token(text) to authenticated;

-- Tercihler (karar 3) ----------------------------------------------------------

alter table public.profile_private
  add column notify_requests boolean not null default true,
  add column notify_messages boolean not null default true,
  add column notify_matches boolean not null default true,
  add column notify_coach boolean not null default true;

-- `profile_private` satırı henüz olmayabilir; ilk ayarda oluşur.
create function public.set_notification_prefs(
  requests boolean,
  messages boolean,
  matches boolean,
  coach boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  insert into public.profile_private as p
    (user_id, notify_requests, notify_messages, notify_matches, notify_coach)
  values (me, requests, messages, matches, coach)
  on conflict (user_id) do update
    set notify_requests = excluded.notify_requests,
        notify_messages = excluded.notify_messages,
        notify_matches = excluded.notify_matches,
        notify_coach = excluded.notify_coach,
        updated_at = now();
end;
$$;

revoke execute on function public.set_notification_prefs(boolean, boolean, boolean, boolean)
  from public, anon;
grant execute on function public.set_notification_prefs(boolean, boolean, boolean, boolean)
  to authenticated;

-- Bildirimler ------------------------------------------------------------------

create type public.notification_kind as enum (
  'request_received',   -- sana teklif geldi
  'request_accepted',   -- teklifin / açık ilanın kabul edildi
  'message',            -- yeni mesaj (sohbet başına tek satır)
  'result_pending',     -- rakip skor ya da "gelmedi" girdi, onay bekliyor
  'result_disputed',    -- girdiğin sonuca itiraz edildi
  'match_reminder',     -- maçtan 2 saat önce
  'coach_conversation', -- hocaya deneme dersi isteği
  'coach_verification'  -- doğrulama sonucu
);

-- pending: gönderilecek; sent: gitti; skipped: tercih kapalı, telefon yok ya da seyreltildi;
-- failed: Expo reddetti.
create type public.push_status as enum ('pending', 'sent', 'skipped', 'failed');

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind public.notification_kind not null,
  -- Ekrana gitmek için id'ler ve metin parametreleri (ad, önizleme). Metni uygulama kurar.
  payload jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  push_status public.push_status not null default 'pending',
  pushed_at timestamptz,
  created_at timestamptz not null default now()
);

comment on table public.notifications is
  'Uygulama içi bildirim merkezi; tetikleyiciler yazar, 60 gün sonra silinir.';

create index notifications_user_idx on public.notifications (user_id, created_at desc);
create index notifications_pending_idx on public.notifications (created_at)
  where push_status = 'pending';
create index notifications_created_idx on public.notifications (created_at);
-- Mesajda sohbet başına tek satır (karar 4).
create unique index notifications_message_unique
  on public.notifications (user_id, ((payload ->> 'conversation_id')))
  where kind = 'message';

revoke all on table public.notifications from anon, authenticated;
grant select on table public.notifications to authenticated;
grant update (read_at) on table public.notifications to authenticated;
grant all on table public.notifications to service_role;
alter table public.notifications enable row level security;

create policy "notifications_select_own" on public.notifications
  for select to authenticated
  using ((select auth.uid()) = user_id);

-- Yalnızca okundu bilgisi değişebilir (kolon yetkisi).
create policy "notifications_update_own" on public.notifications
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

alter publication supabase_realtime add table public.notifications;

-- Bildirim türünün tercih kategorisi açık mı? Satır yoksa hepsi açık.
create function public.wants_push(target uuid, kind public.notification_kind)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select case
       when kind in ('request_received', 'request_accepted') then p.notify_requests
       when kind = 'message' then p.notify_messages
       when kind in ('result_pending', 'result_disputed', 'match_reminder') then p.notify_matches
       else p.notify_coach
     end
     from public.profile_private p where p.user_id = target),
    true
  );
$$;

-- `send-push`'u dürt. Adres ya da sır vault'ta yoksa (testler, ayarlanmamış ortam) sessizce
-- geçer; satırlar `pending` kalır.
create function public.request_push_dispatch()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  url text;
  secret text;
begin
  select decrypted_secret into url from vault.decrypted_secrets where name = 'send_push_url';
  select decrypted_secret into secret from vault.decrypted_secrets where name = 'send_push_secret';
  if url is null or secret is null then
    return;
  end if;
  perform net.http_post(
    url := url,
    body := '{}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-push-secret', secret),
    timeout_milliseconds := 5000
  );
end;
$$;

-- Tek giriş noktası. Mesajda var olan satırı tazeler; aynı sohbetten 3 dakikada bir push.
create function public.notify(
  target uuid,
  notification_kind public.notification_kind,
  notification_payload jsonb
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  status public.push_status;
begin
  if target is null then
    return;
  end if;

  status := case
    when not public.wants_push(target, notification_kind) then 'skipped'
    when not exists (select 1 from public.push_tokens t where t.user_id = target) then 'skipped'
    else 'pending'
  end;

  if notification_kind = 'message' then
    insert into public.notifications as n (user_id, kind, payload, push_status)
    values (target, notification_kind, notification_payload, status)
    on conflict (user_id, ((payload ->> 'conversation_id'))) where kind = 'message'
    do update set
      payload = excluded.payload,
      read_at = null,
      created_at = now(),
      push_status = case
        when n.pushed_at > now() - interval '3 minutes' and n.read_at is null then 'skipped'
        else excluded.push_status
      end
    returning n.push_status into status;
  else
    insert into public.notifications (user_id, kind, payload, push_status)
    values (target, notification_kind, notification_payload, status);
  end if;

  if status = 'pending' then
    perform public.request_push_dispatch();
  end if;
end;
$$;

revoke execute on function public.wants_push(uuid, public.notification_kind) from public, anon, authenticated;
revoke execute on function public.request_push_dispatch() from public, anon, authenticated;
revoke execute on function public.notify(uuid, public.notification_kind, jsonb)
  from public, anon, authenticated;

create function public.display_name(target uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select full_name from public.profiles where id = target;
$$;

revoke execute on function public.display_name(uuid) from public, anon, authenticated;

-- Teklifler --------------------------------------------------------------------

create function public.match_requests_notify()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.to_user is not null and new.status = 'pending' then
      perform public.notify(new.to_user, 'request_received', jsonb_build_object(
        'request_id', new.id, 'name', public.display_name(new.from_user), 'type', new.type
      ));
    end if;
  elsif old.status = 'pending' and new.status = 'accepted' then
    -- Reddedilen ya da süresi dolan teklif bildirim göndermez (karar 3).
    perform public.notify(new.from_user, 'request_accepted', jsonb_build_object(
      'request_id', new.id, 'name', public.display_name(new.accepted_by), 'type', new.type,
      'time', new.accepted_time
    ));
  end if;
  return null;
end;
$$;

create trigger match_requests_notify
  after insert or update of status on public.match_requests
  for each row execute function public.match_requests_notify();

-- Mesajlar ---------------------------------------------------------------------

create function public.messages_notify()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  coach uuid;
  student uuid;
  member record;
begin
  if new.is_system then
    if new.body = 'trial_requested' then
      select c.coach_id into coach from public.conversations c where c.id = new.conversation_id;
      select m.user_id into student from public.conversation_members m
      where m.conversation_id = new.conversation_id and m.user_id <> coach;
      perform public.notify(coach, 'coach_conversation', jsonb_build_object(
        'conversation_id', new.conversation_id, 'name', public.display_name(student),
        'trial', true
      ));
    end if;
    return null;
  end if;

  for member in
    select m.user_id from public.conversation_members m
    where m.conversation_id = new.conversation_id
      and m.user_id is distinct from new.sender_id
      and m.hidden_at is null
  loop
    perform public.notify(member.user_id, 'message', jsonb_build_object(
      'conversation_id', new.conversation_id,
      'sender_id', new.sender_id,
      'name', public.display_name(new.sender_id),
      'preview', left(new.body, 100),
      'image', new.image_path is not null
    ));
  end loop;
  return null;
end;
$$;

create trigger messages_notify
  after insert on public.messages
  for each row execute function public.messages_notify();

-- Sohbet okununca o sohbetin bildirimi de okunmuş olur.
create function public.conversation_members_read_notify()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.notifications
  set read_at = new.last_read_at
  where user_id = new.user_id
    and kind = 'message'
    and payload ->> 'conversation_id' = new.conversation_id::text
    and read_at is null
    and created_at <= new.last_read_at;
  return null;
end;
$$;

create trigger conversation_members_read_notify
  after update of last_read_at on public.conversation_members
  for each row execute function public.conversation_members_read_notify();

-- Maçlar -----------------------------------------------------------------------

alter table public.matches add column reminded_at timestamptz;

create function public.matches_notify()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.submitted_by is null and new.submitted_by is not null then
    perform public.notify(
      case when new.submitted_by = new.player_a then new.player_b else new.player_a end,
      'result_pending',
      jsonb_build_object(
        'match_id', new.id, 'name', public.display_name(new.submitted_by),
        'no_show', new.no_show_user is not null
      )
    );
  end if;
  if old.status <> 'disputed' and new.status = 'disputed' then
    perform public.notify(new.submitted_by, 'result_disputed', jsonb_build_object(
      'match_id', new.id,
      'name', public.display_name(
        case when new.submitted_by = new.player_a then new.player_b else new.player_a end
      )
    ));
  end if;
  return null;
end;
$$;

create trigger matches_notify
  after update of submitted_by, status on public.matches
  for each row execute function public.matches_notify();

-- Hoca doğrulama ---------------------------------------------------------------

create function public.coach_profiles_notify()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.verification_status = 'pending' and new.verification_status in ('verified', 'rejected') then
    perform public.notify(new.user_id, 'coach_verification', jsonb_build_object(
      'status', new.verification_status
    ));
  end if;
  return null;
end;
$$;

create trigger coach_profiles_notify
  after update of verification_status on public.coach_profiles
  for each row execute function public.coach_profiles_notify();

revoke execute on function public.match_requests_notify() from public, anon, authenticated;
revoke execute on function public.messages_notify() from public, anon, authenticated;
revoke execute on function public.conversation_members_read_notify() from public, anon, authenticated;
revoke execute on function public.matches_notify() from public, anon, authenticated;
revoke execute on function public.coach_profiles_notify() from public, anon, authenticated;

-- Zamanlanmış iş: hatırlatma, temizlik, takılan push'lar --------------------------

create function public.process_notifications()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  m record;
begin
  -- Maçtan 2 saat önce; maç zaten 2 saatten yakın bir zamana kurulduysa hatırlatma yok.
  for m in
    update public.matches
    set reminded_at = now()
    where status = 'scheduled'
      and reminded_at is null
      and scheduled_at > now()
      and scheduled_at <= now() + interval '2 hours'
      and scheduled_at - created_at > interval '2 hours'
    returning id, player_a, player_b, scheduled_at, court_id
  loop
    perform public.notify(m.player_a, 'match_reminder', jsonb_build_object(
      'match_id', m.id, 'name', public.display_name(m.player_b), 'time', m.scheduled_at,
      'court', (select c.name from public.courts c where c.id = m.court_id)
    ));
    perform public.notify(m.player_b, 'match_reminder', jsonb_build_object(
      'match_id', m.id, 'name', public.display_name(m.player_a), 'time', m.scheduled_at,
      'court', (select c.name from public.courts c where c.id = m.court_id)
    ));
  end loop;

  delete from public.notifications where created_at < now() - interval '60 days';

  -- Dürtme kaybolduysa (fonksiyon kapalıydı, ağ hatası) yeniden dene; bir saatten eskisi
  -- artık anlamsız.
  update public.notifications set push_status = 'skipped'
  where push_status = 'pending' and created_at < now() - interval '1 hour';
  if exists (
    select 1 from public.notifications
    where push_status = 'pending' and created_at < now() - interval '1 minute'
  ) then
    perform public.request_push_dispatch();
  end if;
end;
$$;

revoke execute on function public.process_notifications() from public, anon, authenticated;

select cron.schedule(
  'process-notifications',
  '*/10 * * * *',
  $$select public.process_notifications()$$
);

-- `send-push` için: bekleyen push'ları kilitleyerek alır ve "gitti" sayar (aynı anda iki
-- dürtme aynı bildirimi iki kez göndermesin). Telefon adresleri ve uygulama simgesindeki
-- okunmamış sayısıyla döner. Expo reddederse fonksiyon `push_failed` ile düzeltir.
create function public.claim_push_batch(max_count integer default 100)
returns table (
  id uuid,
  user_id uuid,
  kind public.notification_kind,
  payload jsonb,
  tokens text[],
  badge integer
)
language sql
security definer
set search_path = ''
as $$
  with claimed as (
    update public.notifications n
    set push_status = 'sent', pushed_at = now()
    where n.id in (
      select p.id from public.notifications p
      where p.push_status = 'pending'
      order by p.created_at
      limit max_count
      for update skip locked
    )
    returning n.id, n.user_id, n.kind, n.payload
  )
  select c.id, c.user_id, c.kind, c.payload,
    coalesce((select array_agg(t.token) from public.push_tokens t where t.user_id = c.user_id), '{}'),
    (select count(*)::integer from public.notifications u
     where u.user_id = c.user_id and u.read_at is null)
  from claimed c;
$$;

-- Hiçbir telefona ulaşamayan bildirim `failed`; geçersiz adresler silinir.
create function public.push_failed(notification_ids uuid[], dead_tokens text[])
returns void
language sql
security definer
set search_path = ''
as $$
  update public.notifications set push_status = 'failed' where id = any (notification_ids);
  delete from public.push_tokens where token = any (dead_tokens);
$$;

revoke execute on function public.claim_push_batch(integer) from public, anon, authenticated;
revoke execute on function public.push_failed(uuid[], text[]) from public, anon, authenticated;
grant execute on function public.claim_push_batch(integer) to service_role;
grant execute on function public.push_failed(uuid[], text[]) to service_role;
