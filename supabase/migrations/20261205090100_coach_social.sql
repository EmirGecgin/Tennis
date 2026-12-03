-- Faz 5: hocayla sohbet, yorumlar ve hoca paneli (docs/plans/faz-5.md, karar 5–8).

-- Hoca sohbeti (karar 5) ---------------------------------------------------------

-- Hocayla açılan sohbet hocayı taşır; teklif sohbetinde boştur. İkisi birden dolu olamaz.
alter table public.conversations
  add column coach_id uuid references public.profiles (id) on delete set null,
  add constraint conversations_single_origin check (match_request_id is null or coach_id is null);

create index conversations_coach_idx on public.conversations (coach_id) where coach_id is not null;

-- Öğrenci hocayla sohbet açar ya da var olanı döndürür (öğrenci–hoca arasında tek sohbet).
-- `trial`: "Deneme dersi iste" (karar 7): sohbete sistem mesajı eklenir (24 saatte bir).
create function public.start_coach_conversation(coach uuid, trial boolean default false)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  conversation uuid;
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  if coach = me then
    raise exception 'cannot message yourself' using errcode = '23514', hint = 'self';
  end if;
  if not exists (
    select 1 from public.coach_profiles c
    join public.profiles p on p.id = c.user_id
    where c.user_id = coach and c.is_listed and p.role = 'coach'
  ) then
    raise exception 'coach not found' using errcode = 'P0002', hint = 'not_found';
  end if;
  if public.is_blocked_with(coach) then
    raise exception 'cannot message this coach' using errcode = '42501', hint = 'blocked';
  end if;

  -- Aynı çift için eşzamanlı iki istek iki sohbet açmasın.
  perform pg_advisory_xact_lock(hashtextextended('coach-conversation:' || coach || ':' || me, 0));

  select c.id into conversation
  from public.conversations c
  join public.conversation_members m on m.conversation_id = c.id and m.user_id = me
  where c.coach_id = coach
  limit 1;

  if conversation is null then
    insert into public.conversations (coach_id) values (coach) returning id into conversation;
    insert into public.conversation_members (conversation_id, user_id)
    values (conversation, me), (conversation, coach);
  end if;

  if trial and not exists (
    select 1 from public.messages
    where conversation_id = conversation
      and is_system and body = 'trial_requested'
      and created_at > now() - interval '24 hours'
  ) then
    insert into public.messages (conversation_id, sender_id, is_system, body)
    values (conversation, null, true, 'trial_requested');
  end if;

  return conversation;
end;
$$;

revoke execute on function public.start_coach_conversation(uuid, boolean) from public, anon;
grant execute on function public.start_coach_conversation(uuid, boolean) to authenticated;

-- Sohbet listesi artık sohbetin hocasını da döndürür (dönüş tipi değiştiği için yeniden).
drop function public.my_conversations();

create function public.my_conversations()
returns table (
  conversation_id uuid,
  match_request_id uuid,
  coach_id uuid,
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
    c.coach_id,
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

-- Yorumlar (karar 6) -------------------------------------------------------------

create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references public.coach_profiles (user_id) on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  rating smallint not null constraint reviews_rating_range check (rating between 1 and 5),
  comment text
    constraint reviews_comment_length check (char_length(comment) <= 500)
    constraint reviews_comment_not_blank check (comment is null or btrim(comment) <> ''),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reviews_one_per_author unique (coach_id, author_id),
  constraint reviews_not_self check (coach_id <> author_id)
);

comment on table public.reviews is 'Hoca yorumları; kişi başı tek, yalnızca hocayla yazışmış olan yazar.';

create index reviews_coach_idx on public.reviews (coach_id, created_at desc);
create index reviews_author_idx on public.reviews (author_id);

-- Oturumdaki kullanıcı bu hocaya yorum yazabilir mi: hocayla sohbeti var ve hoca o sohbette
-- en az bir mesaj yazmış; engel yok. Yalnızca çağıranın kendi durumunu söyler.
create function public.can_review_coach(coach uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coach <> (select auth.uid())
    and not public.is_blocked_with(coach)
    and exists (
      select 1
      from public.conversations c
      join public.conversation_members me
        on me.conversation_id = c.id and me.user_id = (select auth.uid())
      where c.coach_id = coach
        and exists (
          select 1 from public.messages m
          where m.conversation_id = c.id and m.sender_id = coach and not m.is_system
        )
    );
$$;

revoke execute on function public.can_review_coach(uuid) from public, anon;
grant execute on function public.can_review_coach(uuid) to authenticated;

create function public.reviews_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.comment := nullif(btrim(new.comment), '');
  if tg_op = 'UPDATE' then
    new.updated_at := now();
  end if;
  return new;
end;
$$;

create trigger reviews_before_write
  before insert or update on public.reviews
  for each row execute function public.reviews_before_write();

revoke execute on function public.reviews_before_write() from public, anon, authenticated;

-- Puan ortalaması ve sayısı her değişiklikte yeniden hesaplanır.
create function public.reviews_after_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  target uuid := coalesce(new.coach_id, old.coach_id);
begin
  update public.coach_profiles c
  set rating_avg = coalesce((select round(avg(r.rating), 2) from public.reviews r where r.coach_id = target), 0),
      rating_count = (select count(*) from public.reviews r where r.coach_id = target)
  where c.user_id = target;
  return null;
end;
$$;

create trigger reviews_after_change
  after insert or update or delete on public.reviews
  for each row execute function public.reviews_after_change();

revoke execute on function public.reviews_after_change() from public, anon, authenticated;

revoke all on table public.reviews from anon, authenticated;
grant select, delete on table public.reviews to authenticated;
grant insert (coach_id, author_id, rating, comment) on table public.reviews to authenticated;
grant update (rating, comment) on table public.reviews to authenticated;
grant all on table public.reviews to service_role;

alter table public.reviews enable row level security;

-- Yorumları giriş yapan herkes okur; yazarı ya da hocasıyla arasında engel olanlar hariç.
create policy "reviews_select_visible" on public.reviews
  for select to authenticated
  using (not public.is_blocked_with(author_id) and not public.is_blocked_with(coach_id));

-- Kendi adına ve yalnızca kuralı karşılıyorsa yazar.
create policy "reviews_insert_allowed" on public.reviews
  for insert to authenticated
  with check (author_id = (select auth.uid()) and public.can_review_coach(coach_id));

-- Yazar kendi yorumunu düzenler ve siler.
create policy "reviews_update_own" on public.reviews
  for update to authenticated
  using (author_id = (select auth.uid()))
  with check (author_id = (select auth.uid()));

create policy "reviews_delete_own" on public.reviews
  for delete to authenticated
  using (author_id = (select auth.uid()));

-- Şikâyet: hoca ve yorum hedefleri artık gerçek -------------------------------------

create or replace function public.report_target_exists(kind public.report_target, target uuid)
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
  elsif kind = 'coach' then
    return target <> (select auth.uid())
      and exists (select 1 from public.coach_profiles where user_id = target);
  elsif kind = 'review' then
    return exists (
      select 1 from public.reviews where id = target and author_id <> (select auth.uid())
    );
  end if;
  -- Diğer türler ilgili fazlarda açılacak.
  return false;
end;
$$;

-- Hoca paneli -----------------------------------------------------------------------

-- Oturumdaki hocanın son 30 gündeki profil görüntülenmesi ve yeni sohbet sayısı.
create function public.my_coach_stats()
returns table (views_30d integer, conversations_30d integer)
language sql
stable
security definer
set search_path = ''
as $$
  select
    (
      select count(*)::integer from public.coach_profile_views v
      where v.coach_id = (select auth.uid())
        and v.day > (now() at time zone 'Europe/Istanbul')::date - 30
    ),
    (
      select count(*)::integer from public.conversations c
      where c.coach_id = (select auth.uid()) and c.created_at > now() - interval '30 days'
    );
$$;

revoke execute on function public.my_coach_stats() from public, anon;
grant execute on function public.my_coach_stats() to authenticated;
