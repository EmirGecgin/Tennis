-- Faz 4: sonuç akışı, Elo, güven puanı, otomatik onay (ROADMAP 7; docs/plans/faz-4.md, karar 2–7, 10).

-- Elo geçmişi -----------------------------------------------------------------

create table public.elo_history (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  match_id uuid not null references public.matches (id) on delete cascade,
  elo_before integer not null,
  elo_after integer not null,
  created_at timestamptz not null default now(),
  unique (user_id, match_id)
);

comment on table public.elo_history is 'Onaylanan her tekler maçında oyuncunun Elo değişimi.';

create index elo_history_user_idx on public.elo_history (user_id, created_at);

revoke all on table public.elo_history from anon, authenticated;
grant select on table public.elo_history to authenticated;
grant all on table public.elo_history to service_role;

alter table public.elo_history enable row level security;

-- Elo grafiği yalnızca sahibine açık (karar 10). Yazma yalnızca confirm_match_result().
create policy "elo_history_select_own" on public.elo_history
  for select to authenticated
  using (user_id = (select auth.uid()));

-- Seviye değişince Elo ancak ilk onaylı tekler maçına kadar seviyeye göre güncellenir.
create or replace function public.profiles_before_write()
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
    if new.self_level is distinct from old.self_level
      and not exists (select 1 from public.elo_history h where h.user_id = new.id)
    then
      new.elo := public.starting_elo(new.self_level);
    end if;
    new.updated_at := now();
  end if;

  return new;
end;
$$;

-- Kurallar --------------------------------------------------------------------

/** İtiraz ve otomatik onay süresi (ROADMAP 7). */
create function public.match_response_window()
returns interval
language sql
immutable
set search_path = ''
as $$ select interval '72 hours' $$;

/** Sonuç hiç girilmezse maçın kapandığı süre (karar 7). */
create function public.match_result_deadline()
returns interval
language sql
immutable
set search_path = ''
as $$ select interval '7 days' $$;

-- Güven puanını sınırlar içinde değiştirir (0–100).
create function public.adjust_trust(target uuid, delta integer)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.profiles
  set trust_score = least(100, greatest(0, trust_score + delta))
  where id = target;
$$;

revoke execute on function public.adjust_trust(uuid, integer) from public, anon, authenticated;

-- Elo K faktörü: ilk 10 onaylı maçta 40, sonra 24.
create function public.elo_k_factor(target uuid)
returns integer
language sql
stable
set search_path = ''
as $$
  select case when count(*) < 10 then 40 else 24 end
  from public.elo_history where user_id = target;
$$;

revoke execute on function public.elo_k_factor(uuid) from public, anon, authenticated;

-- Sonucu kesinleştirir: maç `completed`, tekler maçında Elo ve elo_history, iki oyuncuya +2 güven.
-- `confirmer` otomatik onayda boştur. İtirazlı maç buraya gelmez.
create function public.confirm_match_result(target_match uuid, confirmer uuid default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  m public.matches;
  elo_a integer;
  elo_b integer;
  k_a integer;
  k_b integer;
  expected_a numeric;
  actual_a numeric;
  new_a integer;
  new_b integer;
begin
  select * into m from public.matches where id = target_match for update;
  if not found then
    raise exception 'match not found' using errcode = 'P0002';
  end if;
  if m.status <> 'awaiting_result' or m.submitted_by is null or m.no_show_user is not null then
    raise exception 'match has no result to confirm' using errcode = 'P0001', hint = 'not_awaiting';
  end if;

  update public.matches
  set status = 'completed', confirmed_by = confirmer, confirmed_at = now()
  where id = target_match;

  if m.type = 'singles' and m.winner is not null
    and m.player_a is not null and m.player_b is not null
  then
    -- İki profili sabit sırayla kilitle (eşzamanlı onaylarda kilitlenme olmasın).
    perform 1 from public.profiles
    where id in (m.player_a, m.player_b)
    order by id
    for update;

    select elo into elo_a from public.profiles where id = m.player_a;
    select elo into elo_b from public.profiles where id = m.player_b;
    k_a := public.elo_k_factor(m.player_a);
    k_b := public.elo_k_factor(m.player_b);

    expected_a := 1 / (1 + power(10::numeric, (elo_b - elo_a) / 400.0));
    actual_a := case when m.winner = m.player_a then 1 else 0 end;
    new_a := elo_a + round(k_a * (actual_a - expected_a))::integer;
    new_b := elo_b + round(k_b * ((1 - actual_a) - (1 - expected_a)))::integer;

    update public.profiles set elo = new_a where id = m.player_a;
    update public.profiles set elo = new_b where id = m.player_b;
    insert into public.elo_history (user_id, match_id, elo_before, elo_after)
    values (m.player_a, m.id, elo_a, new_a), (m.player_b, m.id, elo_b, new_b);
  end if;

  if m.player_a is not null then
    perform public.adjust_trust(m.player_a, 2);
  end if;
  if m.player_b is not null then
    perform public.adjust_trust(m.player_b, 2);
  end if;
end;
$$;

revoke execute on function public.confirm_match_result(uuid, uuid) from public, anon, authenticated;

-- Gelmeme bildirimini kesinleştirir: maç `no_show`, gelmeyene −15.
create function public.finalize_no_show(target_match uuid, confirmer uuid default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  m public.matches;
begin
  select * into m from public.matches where id = target_match for update;
  if not found or m.status <> 'awaiting_result' or m.no_show_user is null then
    raise exception 'no pending no-show report' using errcode = 'P0001', hint = 'not_awaiting';
  end if;

  update public.matches
  set status = 'no_show', confirmed_by = confirmer, confirmed_at = now()
  where id = target_match;

  perform public.adjust_trust(m.no_show_user, -15);
end;
$$;

revoke execute on function public.finalize_no_show(uuid, uuid) from public, anon, authenticated;

-- Oturumdaki kullanıcının oynadığı maçı kilitleyip döndürür; tekler/çiftler oyuncusu değilse hata.
create function public.lock_my_match(target_match uuid)
returns public.matches
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  m public.matches;
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  select * into m from public.matches where id = target_match for update;
  -- Oyuncu alanı boş olabilir (hesap silindi); `not in` boşlukla yanlış sonuç verir.
  if not found or (me is distinct from m.player_a and me is distinct from m.player_b) then
    raise exception 'match not found' using errcode = 'P0002';
  end if;
  -- Saati geçen maç, zamanlanmış görevi beklemeden sonuç aşamasına geçer.
  if m.status = 'scheduled' and m.scheduled_at <= now() then
    update public.matches set status = 'awaiting_result' where id = target_match
    returning * into m;
  end if;
  return m;
end;
$$;

revoke execute on function public.lock_my_match(uuid) from public, anon, authenticated;

-- İstemcinin çağırdığı fonksiyonlar -------------------------------------------

-- Skoru gir (karar 4). Tekler maçında skor zorunlu; çiftlere 4. kişi ve antrenmanda isteğe
-- bağlı ve kazanan tutulmaz. Karşı taraf yanıt vermeden önce gönderen düzeltebilir.
create function public.submit_match_result(
  match_id uuid,
  score jsonb default null,
  unfinished boolean default false
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  m public.matches;
  side text;
begin
  m := public.lock_my_match(submit_match_result.match_id);

  if m.status <> 'awaiting_result' then
    raise exception 'result can be entered after the match time'
      using errcode = 'P0001', hint = 'not_awaiting';
  end if;
  if m.no_show_user is not null or (m.submitted_by is not null and m.submitted_by <> me) then
    raise exception 'the other player already responded'
      using errcode = 'P0001', hint = 'already_submitted';
  end if;
  if m.player_a is null or m.player_b is null then
    raise exception 'the other player left' using errcode = 'P0001', hint = 'not_awaiting';
  end if;

  if m.type = 'singles' or submit_match_result.score is not null then
    side := public.validate_match_score(submit_match_result.score, submit_match_result.unfinished);
  end if;
  if m.type <> 'singles' then
    side := null;
  end if;

  update public.matches
  set score = nullif(submit_match_result.score, '[]'::jsonb),
      unfinished = submit_match_result.unfinished,
      winner = case side when 'a' then m.player_a when 'b' then m.player_b end,
      submitted_by = me,
      submitted_at = now()
  where id = m.id;
end;
$$;

revoke execute on function public.submit_match_result(uuid, jsonb, boolean) from public, anon;
grant execute on function public.submit_match_result(uuid, jsonb, boolean) to authenticated;

-- Karşı taraf sonucu ya da gelmeme bildirimini onaylar veya itiraz eder.
create function public.respond_to_match_result(
  match_id uuid,
  action text,
  reason text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  m public.matches;
begin
  m := public.lock_my_match(respond_to_match_result.match_id);

  if m.status <> 'awaiting_result' or m.submitted_by is null then
    raise exception 'nothing to respond to' using errcode = 'P0001', hint = 'not_awaiting';
  end if;
  if m.submitted_by = me then
    raise exception 'only the other player can respond' using errcode = '42501';
  end if;

  if action = 'confirm' then
    if m.no_show_user is not null then
      perform public.finalize_no_show(m.id, me);
    else
      perform public.confirm_match_result(m.id, me);
    end if;
  elsif action = 'dispute' then
    if reason is null or char_length(btrim(reason)) = 0 then
      raise exception 'a reason is required' using errcode = '23514', hint = 'reason_required';
    end if;
    update public.matches
    set status = 'disputed', dispute_reason = btrim(reason)
    where id = m.id;
  else
    raise exception 'unknown action' using errcode = '22023';
  end if;
end;
$$;

revoke execute on function public.respond_to_match_result(uuid, text, text) from public, anon;
grant execute on function public.respond_to_match_result(uuid, text, text) to authenticated;

-- Rakip gelmedi (karar 6): maç saatinden sonra 72 saat içinde, sonuç girilmeden önce.
create function public.report_no_show(match_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  m public.matches;
begin
  m := public.lock_my_match(report_no_show.match_id);

  if m.status <> 'awaiting_result' or m.submitted_by is not null then
    raise exception 'cannot report a no-show now' using errcode = 'P0001', hint = 'not_awaiting';
  end if;
  if m.scheduled_at + public.match_response_window() < now() then
    raise exception 'no-show reports close 72 hours after the match'
      using errcode = 'P0001', hint = 'too_late';
  end if;

  update public.matches
  set no_show_user = case when m.player_a = me then m.player_b else m.player_a end,
      submitted_by = me,
      submitted_at = now()
  where id = m.id;
end;
$$;

revoke execute on function public.report_no_show(uuid) from public, anon;
grant execute on function public.report_no_show(uuid) to authenticated;

-- Maçı iptal et: yalnızca maç saatinden önce; 12 saatten az kala iptal edene −5.
create function public.cancel_match(match_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  m public.matches;
begin
  m := public.lock_my_match(cancel_match.match_id);

  if m.status <> 'scheduled' then
    raise exception 'only upcoming matches can be cancelled'
      using errcode = 'P0001', hint = 'not_scheduled';
  end if;

  update public.matches
  set status = 'cancelled', cancelled_by = me, cancelled_at = now()
  where id = m.id;

  if m.scheduled_at - now() < interval '12 hours' then
    perform public.adjust_trust(me, -5);
  end if;
end;
$$;

revoke execute on function public.cancel_match(uuid) from public, anon;
grant execute on function public.cancel_match(uuid) to authenticated;

-- Profil özeti (karar 10) ------------------------------------------------------

-- Bir oyuncunun tekler galibiyet/mağlubiyeti ve tamamlanan maç sayısı. Engel varsa boş.
create function public.player_match_stats(target uuid)
returns table (wins integer, losses integer, played integer)
language sql
stable
security definer
set search_path = ''
as $$
  select
    count(*) filter (where m.type = 'singles' and m.winner = target)::integer,
    count(*) filter (
      where m.type = 'singles' and m.winner is not null and m.winner <> target
    )::integer,
    count(*)::integer
  from public.matches m
  where m.status = 'completed'
    and target in (m.player_a, m.player_b)
    and (select auth.uid()) is not null
    and (target = (select auth.uid()) or not public.is_blocked_with(target));
$$;

revoke execute on function public.player_match_stats(uuid) from public, anon;
grant execute on function public.player_match_stats(uuid) to authenticated;

-- Son tamamlanan maçlar (en fazla `max_count`, üst sınır 20): rakip, skor (oyuncunun
-- tarafından), sonuç. Engel varsa boş. Skor ve rakip dışında maç ayrıntısı vermez.
create function public.player_recent_matches(target uuid, max_count integer default 10)
returns table (
  match_id uuid,
  played_at timestamptz,
  type public.match_request_type,
  opponent_id uuid,
  score jsonb,
  unfinished boolean,
  won boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    m.id,
    m.scheduled_at,
    m.type,
    case when m.player_a = target then m.player_b else m.player_a end,
    -- Skor her zaman "a" = target olacak şekilde çevrilir.
    case
      when m.player_a = target or m.score is null then m.score
      else (
        select jsonb_agg(
          jsonb_strip_nulls(jsonb_build_object(
            'a', s -> 'b',
            'b', s -> 'a',
            'tb', case when s ? 'tb' then jsonb_build_array(s -> 'tb' -> 1, s -> 'tb' -> 0) end,
            'mtb', case when s ? 'mtb' then jsonb_build_array(s -> 'mtb' -> 1, s -> 'mtb' -> 0) end
          ))
          order by ord
        )
        from jsonb_array_elements(m.score) with ordinality as e (s, ord)
      )
    end,
    m.unfinished,
    case when m.winner is null then null else m.winner = target end
  from public.matches m
  where m.status = 'completed'
    and target in (m.player_a, m.player_b)
    and (select auth.uid()) is not null
    and (target = (select auth.uid()) or not public.is_blocked_with(target))
  order by m.scheduled_at desc
  limit least(greatest(max_count, 1), 20);
$$;

revoke execute on function public.player_recent_matches(uuid, integer) from public, anon;
grant execute on function public.player_recent_matches(uuid, integer) to authenticated;

-- Zamanlanmış görev ------------------------------------------------------------

-- Saatte bir: saati geçen maçlar sonuç aşamasına; 72 saatte yanıtsız sonuç ve gelmeme
-- bildirimi kesinleşir; 7 günde sonuç girilmeyen maç cezasız kapanır.
create function public.process_matches()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  changed integer := 0;
  n integer;
  target_match uuid;
begin
  update public.matches set status = 'awaiting_result'
  where status = 'scheduled' and scheduled_at <= now();
  get diagnostics n = row_count;
  changed := changed + n;

  for target_match in
    select id from public.matches
    where status = 'awaiting_result'
      and submitted_by is not null
      and submitted_at <= now() - public.match_response_window()
    order by submitted_at
  loop
    if (select no_show_user from public.matches where id = target_match) is null then
      perform public.confirm_match_result(target_match, null);
    else
      perform public.finalize_no_show(target_match, null);
    end if;
    changed := changed + 1;
  end loop;

  update public.matches set status = 'cancelled', cancelled_at = now()
  where status = 'awaiting_result'
    and submitted_by is null
    and scheduled_at <= now() - public.match_result_deadline();
  get diagnostics n = row_count;
  changed := changed + n;

  return changed;
end;
$$;

revoke execute on function public.process_matches() from public, anon, authenticated;

-- Saatte bir, dakika 17'de (teklif görevinden ayrı).
select cron.schedule(
  'process-matches',
  '17 * * * *',
  $$select public.process_matches()$$
);
