-- Faz 3: sohbetler, mesajlar, teklif yanıtı ve mesaj fotoğrafları
-- (docs/plans/faz-3.md, karar 8, 9, 11). Sohbet teklif kabul edilince açılır;
-- Faz 5 (hoca) ve Faz 8 (satıcı) aynı tabloları kullanacak.

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  match_request_id uuid unique references public.match_requests (id) on delete set null,
  last_message_at timestamptz,
  created_at timestamptz not null default now()
);

comment on table public.conversations is 'Birebir sohbetler; üyeler conversation_members içinde.';

create table public.conversation_members (
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  -- Okundu bilgisi üye başına (karar 9): bu andan eski mesajlar okunmuş sayılır.
  last_read_at timestamptz not null default now(),
  -- Engelleyenin listesinden gizlenir; engel kalkınca geri gelir.
  hidden_at timestamptz,
  joined_at timestamptz not null default now(),
  primary key (conversation_id, user_id)
);

create index conversation_members_user_idx on public.conversation_members (user_id);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid default auth.uid() references public.profiles (id) on delete set null,
  -- Sistem mesajında gövde bir kod taşır (ör. `request_accepted`); uygulama çevirir.
  is_system boolean not null default false,
  body text
    constraint messages_body_length check (char_length(body) between 1 and 2000),
  -- `message-images` içindeki yol: "<sohbet id>/<dosya>.jpg".
  image_path text
    constraint messages_image_path check (
      image_path ~ ('^' || conversation_id::text || '/[A-Za-z0-9_-]+\.jpg$')
    ),
  created_at timestamptz not null default now(),
  constraint messages_has_content check (body is not null or image_path is not null),
  constraint messages_body_not_blank check (body is null or btrim(body) <> '')
);

comment on table public.messages is 'Sohbet mesajları; silinmez ve düzenlenmez (şikâyet kanıtı).';

create index messages_conversation_idx on public.messages (conversation_id, created_at desc);
create index messages_sender_idx on public.messages (sender_id, created_at desc);

-- Oturumdaki kullanıcı bu sohbetin üyesi mi? Üye policy'si kendine başvurmasın diye
-- security definer.
create function public.is_conversation_member(conversation uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.conversation_members
    where conversation_id = conversation and user_id = (select auth.uid())
  );
$$;

revoke execute on function public.is_conversation_member(uuid) from public, anon;
grant execute on function public.is_conversation_member(uuid) to authenticated, service_role;

-- Sohbette, oturumdaki kullanıcıyla arasında engel olan biri var mı?
create function public.conversation_has_block(conversation uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.conversation_members m
    where m.conversation_id = conversation
      and m.user_id <> (select auth.uid())
      and public.is_blocked_with(m.user_id)
  );
$$;

revoke execute on function public.conversation_has_block(uuid) from public, anon;
grant execute on function public.conversation_has_block(uuid) to authenticated, service_role;

-- Yetkiler ---------------------------------------------------------------------

revoke all on table public.conversations from anon, authenticated;
grant select on table public.conversations to authenticated;
grant all on table public.conversations to service_role;

revoke all on table public.conversation_members from anon, authenticated;
grant select on table public.conversation_members to authenticated;
grant update (last_read_at) on table public.conversation_members to authenticated;
grant all on table public.conversation_members to service_role;

revoke all on table public.messages from anon, authenticated;
grant select on table public.messages to authenticated;
grant insert (conversation_id, sender_id, body, image_path) on table public.messages to authenticated;
grant all on table public.messages to service_role;

alter table public.conversations enable row level security;
alter table public.conversation_members enable row level security;
alter table public.messages enable row level security;

-- Sohbeti yalnızca üyeleri görür. Sohbet yalnızca teklif kabulüyle (fonksiyonla) açılır.
create policy "conversations_select_member" on public.conversations
  for select to authenticated
  using (public.is_conversation_member(id));

-- Üye, sohbetin diğer üyelerini de görür (karşı tarafın okundu bilgisi için).
create policy "conversation_members_select_member" on public.conversation_members
  for select to authenticated
  using (public.is_conversation_member(conversation_id));

-- Üye yalnızca kendi okundu bilgisini günceller (yalnızca ileri, tetikleyici denetler).
create policy "conversation_members_update_own" on public.conversation_members
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- Mesajları yalnızca sohbetin üyeleri okur.
create policy "messages_select_member" on public.messages
  for select to authenticated
  using (public.is_conversation_member(conversation_id));

-- Üye kendi adına yazar; araya engel girdiyse yazamaz. Sistem mesajını istemci yazamaz.
create policy "messages_insert_member" on public.messages
  for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and public.is_conversation_member(conversation_id)
    and not public.conversation_has_block(conversation_id)
  );

-- Güncelleme ve silme policy'si yok.

-- Okundu bilgisi istemciden geri alınamaz ve gelecekten olamaz.
create function public.conversation_members_before_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated') then
    new.last_read_at := least(greatest(new.last_read_at, old.last_read_at), now());
  end if;
  return new;
end;
$$;

create trigger conversation_members_before_update
  before update on public.conversation_members
  for each row execute function public.conversation_members_before_update();

revoke execute on function public.conversation_members_before_update() from public, anon, authenticated;

-- Mesaj sınırı (saatte 120, karar 8) ve sohbetin son mesaj zamanı.
create function public.messages_before_insert()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  recent integer;
begin
  if current_user in ('anon', 'authenticated') then
    select count(*) into recent
    from public.messages
    where sender_id = new.sender_id and created_at > now() - interval '1 hour';
    if recent >= 120 then
      raise exception 'too many messages' using errcode = 'P0001', hint = 'rate_limit';
    end if;
  end if;
  new.created_at := now();
  return new;
end;
$$;

create trigger messages_before_insert
  before insert on public.messages
  for each row execute function public.messages_before_insert();

revoke execute on function public.messages_before_insert() from public, anon, authenticated;

create function public.messages_after_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.conversations set last_message_at = new.created_at where id = new.conversation_id;
  -- Gönderen kendi mesajını okumuş sayılır.
  if new.sender_id is not null then
    update public.conversation_members
    set last_read_at = greatest(last_read_at, new.created_at)
    where conversation_id = new.conversation_id and user_id = new.sender_id;
  end if;
  return null;
end;
$$;

create trigger messages_after_insert
  after insert on public.messages
  for each row execute function public.messages_after_insert();

revoke execute on function public.messages_after_insert() from public, anon, authenticated;

-- Teklif yanıtı ---------------------------------------------------------------

-- Kabul, ret ve iptal tek kapıdan geçer. Kabulde sohbet ve ilk sistem mesajı aynı işlemde
-- açılır; satır kilitlendiği için açık ilanı iki kişi aynı anda alamaz.
-- Döner: kabulde sohbet kimliği, diğerlerinde null.
create function public.respond_to_match_request(
  request_id uuid,
  action text,
  chosen_time timestamptz default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  request public.match_requests;
  conversation uuid;
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;

  select * into request from public.match_requests where id = request_id for update;
  if not found then
    raise exception 'request not found' using errcode = 'P0002';
  end if;
  if request.status <> 'pending' then
    raise exception 'request is no longer pending' using errcode = 'P0001', hint = 'not_pending';
  end if;

  if action = 'cancel' then
    if request.from_user <> me then
      raise exception 'only the sender can cancel' using errcode = '42501';
    end if;
    update public.match_requests
    set status = 'cancelled', responded_at = now()
    where id = request_id;
    return null;
  end if;

  if action = 'decline' then
    if request.to_user is distinct from me then
      raise exception 'only the recipient can decline' using errcode = '42501';
    end if;
    update public.match_requests
    set status = 'declined', responded_at = now()
    where id = request_id;
    return null;
  end if;

  if action <> 'accept' then
    raise exception 'unknown action' using errcode = '22023';
  end if;

  -- Kabul: alıcı ya da açık ilanı görebilen biri.
  if not (
    request.to_user = me
    or (request.to_user is null and public.can_see_open_request(request))
  ) then
    raise exception 'cannot accept this request' using errcode = '42501';
  end if;
  if public.is_blocked_with(request.from_user) then
    raise exception 'cannot accept this request' using errcode = '42501';
  end if;
  if chosen_time is null or not (chosen_time = any (request.proposed_times)) or chosen_time <= now() then
    raise exception 'choose one of the proposed future times'
      using errcode = '23514', hint = 'invalid_time';
  end if;

  update public.match_requests
  set status = 'accepted',
      to_user = coalesce(to_user, me),
      accepted_by = me,
      accepted_time = chosen_time,
      responded_at = now()
  where id = request_id;

  insert into public.conversations (match_request_id) values (request_id)
  returning id into conversation;
  insert into public.conversation_members (conversation_id, user_id)
  values (conversation, request.from_user), (conversation, me);
  insert into public.messages (conversation_id, sender_id, is_system, body)
  values (conversation, null, true, 'request_accepted');

  return conversation;
end;
$$;

revoke execute on function public.respond_to_match_request(uuid, text, timestamptz) from public, anon;
grant execute on function public.respond_to_match_request(uuid, text, timestamptz) to authenticated;

-- Sohbet listesi: karşı taraf, son mesaj ve okunmamış sayısı. Çağıranın yetkileriyle çalışır.
create function public.my_conversations()
returns table (
  conversation_id uuid,
  match_request_id uuid,
  other_user_id uuid,
  last_message_at timestamptz,
  last_message_body text,
  last_message_is_system boolean,
  last_message_has_image boolean,
  last_message_from_me boolean,
  unread_count integer,
  is_blocked boolean
)
language sql
stable
set search_path = ''
as $$
  select
    c.id,
    c.match_request_id,
    other.user_id,
    c.last_message_at,
    last.body,
    coalesce(last.is_system, false),
    last.image_path is not null,
    coalesce(last.sender_id = (select auth.uid()), false),
    (
      select count(*)::integer from public.messages m
      where m.conversation_id = c.id
        and m.created_at > me.last_read_at
        and m.sender_id is distinct from (select auth.uid())
    ),
    public.is_blocked_with(other.user_id)
  from public.conversation_members me
  join public.conversations c on c.id = me.conversation_id
  left join lateral (
    select m.user_id from public.conversation_members m
    where m.conversation_id = c.id and m.user_id <> me.user_id
    limit 1
  ) other on true
  left join lateral (
    select m.body, m.is_system, m.image_path, m.sender_id from public.messages m
    where m.conversation_id = c.id
    order by m.created_at desc
    limit 1
  ) last on true
  where me.user_id = (select auth.uid()) and me.hidden_at is null
  order by coalesce(c.last_message_at, c.created_at) desc;
$$;

revoke execute on function public.my_conversations() from public, anon;
grant execute on function public.my_conversations() to authenticated;

-- Engelin yan etkileri -------------------------------------------------------

-- Engel konunca iki kişi arasındaki bekleyen teklifler iptal olur ve ortak sohbet
-- engelleyenin listesinden gizlenir; engel kalkınca sohbet geri gelir.
create function public.blocks_after_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    update public.match_requests
    set status = 'cancelled', responded_at = now()
    where status = 'pending'
      and ((from_user = new.blocker_id and to_user = new.blocked_id)
        or (from_user = new.blocked_id and to_user = new.blocker_id));

    update public.conversation_members me
    set hidden_at = now()
    where me.user_id = new.blocker_id
      and exists (
        select 1 from public.conversation_members other
        where other.conversation_id = me.conversation_id and other.user_id = new.blocked_id
      );
    return new;
  end if;

  update public.conversation_members me
  set hidden_at = null
  where me.user_id = old.blocker_id
    and exists (
      select 1 from public.conversation_members other
      where other.conversation_id = me.conversation_id and other.user_id = old.blocked_id
    );
  return old;
end;
$$;

create trigger blocks_after_change
  after insert or delete on public.blocks
  for each row execute function public.blocks_after_change();

revoke execute on function public.blocks_after_change() from public, anon, authenticated;

-- Realtime: yeni mesaj, okundu bilgisi ve teklif değişiklikleri anında gelsin (RLS'ye tabi).
alter publication supabase_realtime
  add table public.messages, public.conversation_members, public.match_requests;

-- Mesaj fotoğrafları -----------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('message-images', 'message-images', false, 1048576, array['image/jpeg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Dosya yolu "<sohbet id>/<dosya>.jpg" mi ve oturumdaki kullanıcı o sohbetin üyesi mi?
-- Biçim doğrulanmadan kimliğe çevrilmez (geçersiz yol hata yerine `false` döner).
create function public.is_member_of_image_path(path text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if path !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/[A-Za-z0-9_-]+\.jpg$' then
    return false;
  end if;
  return public.is_conversation_member(split_part(path, '/', 1)::uuid);
end;
$$;

revoke execute on function public.is_member_of_image_path(text) from public, anon;
grant execute on function public.is_member_of_image_path(text) to authenticated;

-- Yükleme: yol geçerli, kullanıcı üye ve sohbette engel yok.
create function public.can_upload_message_image(path text)
returns boolean
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_member_of_image_path(path) then
    return false;
  end if;
  return not public.conversation_has_block(split_part(path, '/', 1)::uuid);
end;
$$;

revoke execute on function public.can_upload_message_image(text) from public, anon;
grant execute on function public.can_upload_message_image(text) to authenticated;

-- Fotoğrafı yalnızca sohbetin üyeleri okur (imzalı adresle).
create policy "message_images_select_member" on storage.objects
  for select to authenticated
  using (bucket_id = 'message-images' and public.is_member_of_image_path(name));

-- Üye kendi sohbetine yükler; araya engel girdiyse yükleyemez.
create policy "message_images_insert_member" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'message-images'
    and public.can_upload_message_image(name)
  );

-- Silme ve güncelleme policy'si yok: mesaj gibi fotoğraf da kanıttır.
