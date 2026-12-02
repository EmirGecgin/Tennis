-- Faz 4: maçlar ve skor doğrulama (docs/plans/faz-4.md, karar 1–4).
-- Kabul edilen teklif aynı işlemde bir maç satırına dönüşür. İstemci tabloya yazmaz;
-- skor, onay, itiraz, gelmeme ve iptal bir sonraki migration'daki fonksiyonlarla yapılır.

create type public.match_status as enum (
  'scheduled', 'awaiting_result', 'completed', 'disputed', 'no_show', 'cancelled'
);

-- Skor kuralları --------------------------------------------------------------

-- 0–99 arası tam sayıysa değeri, değilse null.
create function public.score_int(value jsonb)
returns integer
language sql
immutable
set search_path = ''
as $$
  select case
    when jsonb_typeof(value) = 'number' and value::text ~ '^[0-9]{1,2}$' then value::text::integer
  end;
$$;

-- Tiebreak skoru geçerli mi: kazanan en az `target` puan, fark en az 2; uzarsa fark tam 2.
create function public.is_valid_tiebreak(x integer, y integer, target integer)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select x is not null and y is not null
    and greatest(x, y) >= target
    and abs(x - y) >= 2
    and (greatest(x, y) = target or abs(x - y) = 2);
$$;

-- Skoru doğrular ve kazanan tarafı ('a' / 'b') döndürür; geçersizse hata verir.
-- Biçim: [{"a": 6, "b": 4}, {"a": 6, "b": 7, "tb": [5, 7]}, {"a": 1, "b": 0, "mtb": [10, 8]}]
-- - En iyi 3 set. 7–6 setinde 7 puanlık tiebreak (`tb`) zorunlu.
-- - Üçüncü set yerine 10 puanlık maç tiebreak'i (`mtb`); set skoru kazanan için 1–0.
-- - Yarım kalan maç (`unfinished`): skor boş olabilir, son set yarım olabilir, kazanan yok.
create function public.validate_match_score(score jsonb, unfinished boolean default false)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  set_score jsonb;
  set_count integer;
  idx integer := 0;
  a integer;
  b integer;
  tie_a integer;
  tie_b integer;
  set_winner text;
  sets_a integer := 0;
  sets_b integer := 0;
begin
  if score is null or score = '[]'::jsonb then
    if unfinished then
      return null;
    end if;
    raise exception 'score is required' using errcode = '23514', hint = 'invalid_score';
  end if;

  if jsonb_typeof(score) <> 'array' then
    raise exception 'score must be a list of sets' using errcode = '23514', hint = 'invalid_score';
  end if;

  set_count := jsonb_array_length(score);
  if set_count > 3 or (set_count < 2 and not unfinished) then
    raise exception 'a match has two or three sets' using errcode = '23514', hint = 'invalid_score';
  end if;

  for set_score in select value from jsonb_array_elements(score) loop
    idx := idx + 1;
    set_winner := null;

    if sets_a = 2 or sets_b = 2 then
      raise exception 'set after the match was decided'
        using errcode = '23514', hint = 'invalid_score';
    end if;

    if jsonb_typeof(set_score) <> 'object'
      or exists (
        select 1 from jsonb_object_keys(set_score) as k where k not in ('a', 'b', 'tb', 'mtb')
      )
    then
      raise exception 'invalid set' using errcode = '23514', hint = 'invalid_score';
    end if;

    a := public.score_int(set_score -> 'a');
    b := public.score_int(set_score -> 'b');
    if a is null or b is null then
      raise exception 'invalid set' using errcode = '23514', hint = 'invalid_score';
    end if;

    if set_score ? 'mtb' then
      -- Maç tiebreak'i yalnızca 1–1'den sonra, üçüncü set olarak.
      if idx <> 3 or set_score ? 'tb' or a + b <> 1
        or jsonb_typeof(set_score -> 'mtb') <> 'array'
        or jsonb_array_length(set_score -> 'mtb') <> 2
      then
        raise exception 'invalid match tiebreak' using errcode = '23514', hint = 'invalid_score';
      end if;
      tie_a := public.score_int(set_score -> 'mtb' -> 0);
      tie_b := public.score_int(set_score -> 'mtb' -> 1);
      if not public.is_valid_tiebreak(tie_a, tie_b, 10) or (tie_a > tie_b) <> (a = 1) then
        raise exception 'invalid match tiebreak' using errcode = '23514', hint = 'invalid_score';
      end if;
      set_winner := case when a = 1 then 'a' else 'b' end;
    elsif (greatest(a, b) = 6 and least(a, b) <= 4) or (greatest(a, b) = 7 and least(a, b) = 5) then
      if set_score ? 'tb' then
        raise exception 'tiebreak only at 7-6' using errcode = '23514', hint = 'invalid_score';
      end if;
      set_winner := case when a > b then 'a' else 'b' end;
    elsif greatest(a, b) = 7 and least(a, b) = 6 then
      if jsonb_typeof(set_score -> 'tb') is distinct from 'array'
        or jsonb_array_length(set_score -> 'tb') <> 2
      then
        raise exception 'tiebreak score required at 7-6'
          using errcode = '23514', hint = 'invalid_score';
      end if;
      tie_a := public.score_int(set_score -> 'tb' -> 0);
      tie_b := public.score_int(set_score -> 'tb' -> 1);
      if not public.is_valid_tiebreak(tie_a, tie_b, 7) or (tie_a > tie_b) <> (a > b) then
        raise exception 'invalid tiebreak' using errcode = '23514', hint = 'invalid_score';
      end if;
      set_winner := case when a > b then 'a' else 'b' end;
    elsif unfinished and idx = set_count and greatest(a, b) <= 6 and not set_score ? 'tb' then
      -- Yarım kalan son set (ör. 4–3, 6–6).
      set_winner := null;
    else
      raise exception 'invalid set score' using errcode = '23514', hint = 'invalid_score';
    end if;

    if set_winner = 'a' then
      sets_a := sets_a + 1;
    elsif set_winner = 'b' then
      sets_b := sets_b + 1;
    end if;
  end loop;

  if unfinished then
    if sets_a = 2 or sets_b = 2 then
      raise exception 'a decided match is not unfinished'
        using errcode = '23514', hint = 'invalid_score';
    end if;
    return null;
  end if;

  if sets_a = 2 then
    return 'a';
  elsif sets_b = 2 then
    return 'b';
  end if;
  raise exception 'the match has no winner' using errcode = '23514', hint = 'invalid_score';
end;
$$;

-- Maçlar ----------------------------------------------------------------------

create table public.matches (
  id uuid primary key default gen_random_uuid(),
  request_id uuid unique references public.match_requests (id) on delete set null,
  type public.match_request_type not null,
  -- Skordaki "a" player_a'yı, "b" player_b'yi gösterir. Teklifi gönderen player_a olur.
  -- Hesap silinince maç karşı tarafın geçmişinde kalır, oyuncu boşalır.
  player_a uuid references public.profiles (id) on delete set null,
  player_b uuid references public.profiles (id) on delete set null,
  -- Çiftlerde dört kişi uygulamadayken kullanılacak (karar 2); şimdilik boş.
  player_c uuid references public.profiles (id) on delete set null,
  player_d uuid references public.profiles (id) on delete set null,
  court_id uuid references public.courts (id) on delete set null,
  scheduled_at timestamptz not null,
  status public.match_status not null default 'scheduled',
  score jsonb,
  -- Yarım kalan maç: kazanan yok, Elo'ya girmez (karar 3).
  unfinished boolean not null default false,
  winner uuid references public.profiles (id) on delete set null,
  -- Sonucu ya da gelmeme bildirimini ilk giren; karşı taraf onaylar ya da itiraz eder.
  submitted_by uuid references public.profiles (id) on delete set null,
  submitted_at timestamptz,
  -- Otomatik onayda boş kalır.
  confirmed_by uuid references public.profiles (id) on delete set null,
  confirmed_at timestamptz,
  no_show_user uuid references public.profiles (id) on delete set null,
  dispute_reason text
    constraint matches_dispute_reason_length check (char_length(dispute_reason) <= 500),
  cancelled_by uuid references public.profiles (id) on delete set null,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint matches_players_differ check (player_a <> player_b)
);

comment on table public.matches is 'Kabul edilen tekliften doğan maçlar ve sonuçları.';
comment on column public.matches.score is
  'Set listesi: [{"a":6,"b":4}, {"a":7,"b":6,"tb":[7,5]}, {"a":1,"b":0,"mtb":[10,8]}]';

create index matches_player_a_idx on public.matches (player_a, scheduled_at desc);
create index matches_player_b_idx on public.matches (player_b, scheduled_at desc);
create index matches_open_idx on public.matches (status, scheduled_at)
  where status in ('scheduled', 'awaiting_result');

create function public.matches_before_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger matches_before_update
  before update on public.matches
  for each row execute function public.matches_before_update();

revoke execute on function public.matches_before_update() from public, anon, authenticated;

-- İstemci yalnızca okur; tüm değişiklikler sunucu fonksiyonlarıyla.
revoke all on table public.matches from anon, authenticated;
grant select on table public.matches to authenticated;
grant all on table public.matches to service_role;

alter table public.matches enable row level security;

-- Maçı yalnızca oyuncuları görür. Başkasının maç özeti `player_recent_matches()` ile.
create policy "matches_select_players" on public.matches
  for select to authenticated
  using (
    (select auth.uid()) in (player_a, player_b, player_c, player_d)
  );

-- Ekleme, güncelleme ve silme policy'si yok.

alter publication supabase_realtime add table public.matches;

-- Teklif yanıtı: kabulde maç da oluşur (karar 1) -----------------------------------

create or replace function public.respond_to_match_request(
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

  insert into public.matches (request_id, type, player_a, player_b, court_id, scheduled_at)
  values (request_id, request.type, request.from_user, me, request.court_id, chosen_time);

  insert into public.conversations (match_request_id) values (request_id)
  returning id into conversation;
  insert into public.conversation_members (conversation_id, user_id)
  values (conversation, request.from_user), (conversation, me);
  insert into public.messages (conversation_id, sender_id, is_system, body)
  values (conversation, null, true, 'request_accepted');

  return conversation;
end;
$$;

-- Faz 3'te kabul edilmiş teklifler için maçları geriye dönük oluştur.
insert into public.matches (request_id, type, player_a, player_b, court_id, scheduled_at)
select r.id, r.type, r.from_user, r.accepted_by, r.court_id, r.accepted_time
from public.match_requests r
where r.status = 'accepted' and r.accepted_by is not null and r.accepted_time is not null
on conflict (request_id) do nothing;
