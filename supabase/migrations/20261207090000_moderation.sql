-- Faz 6A adım 4: moderasyon, admin işlemleri, geri bildirim, uygulama ayarları, davet kodu
-- (docs/plans/faz-6.md, karar 5–7).

-- Admin yetkisi ----------------------------------------------------------------

-- security definer içinde current_user hep sahiptir; çağıranı JWT'den ayırt et. Oturumsuz çağrı
-- (SQL konsolu, zamanlanmış görev) ve servis anahtarı da kabul edilir; anon'a yetki zaten kapalı.
create function public.assert_admin()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not (
    public.is_admin()
    or (select auth.uid()) is null
    or coalesce((select auth.role()), '') = 'service_role'
  ) then
    raise exception 'admins only' using errcode = '42501';
  end if;
end;
$$;

revoke execute on function public.assert_admin() from public, anon, authenticated;

-- Askıya alma (karar 5) ----------------------------------------------------------

-- Boşsa aktif. "Kalıcı" askı uzak bir tarihtir. Askı bitince zamanlanmış görev temizler; böylece
-- eski bir askı başkalarına görünen profil satırında iz bırakmaz.
alter table public.profiles add column suspended_until timestamptz;

-- Nedeni yalnızca kişinin kendisi (askı ekranında) ve admin görür.
alter table public.profile_private
  add column suspension_reason text
    constraint profile_private_suspension_reason_length
    check (char_length(suspension_reason) <= 500);

comment on column public.profiles.suspended_until is 'Askı bitişi; boşsa ya da geçmişse aktif.';

-- Oturumdaki kullanıcı aktif mi? Profili olmayan (onboarding'deki) kullanıcı aktif sayılır.
create function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select not exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and suspended_until > now()
  );
$$;

revoke execute on function public.is_active_user() from public, anon;
grant execute on function public.is_active_user() to authenticated, service_role;

-- Askıdaki kullanıcı hiçbir şey yazamaz. Tetikleyici hem doğrudan tablo yazımını hem de
-- `security definer` fonksiyonların (teklif yanıtı, sonuç girme, hoca sohbeti…) yazdığı satırları
-- yakalar: JWT fonksiyon içinde de aynıdır. Oturumsuz yazım (zamanlanmış görev, servis) serbest.
create function public.enforce_active_user()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) is not null and not public.is_active_user() then
    raise exception 'account suspended' using errcode = '42501', hint = 'suspended';
  end if;
  return new;
end;
$$;

revoke execute on function public.enforce_active_user() from public, anon, authenticated;

create trigger enforce_active_user before insert or update on public.match_requests
  for each row execute function public.enforce_active_user();
create trigger enforce_active_user before insert on public.conversations
  for each row execute function public.enforce_active_user();
create trigger enforce_active_user before insert on public.messages
  for each row execute function public.enforce_active_user();
create trigger enforce_active_user before update on public.matches
  for each row execute function public.enforce_active_user();
create trigger enforce_active_user before insert or update on public.reviews
  for each row execute function public.enforce_active_user();
create trigger enforce_active_user before insert or update on public.coach_profiles
  for each row execute function public.enforce_active_user();
create trigger enforce_active_user before insert on public.courts
  for each row execute function public.enforce_active_user();
create trigger enforce_active_user before insert on public.reports
  for each row execute function public.enforce_active_user();

-- Profil düzenleme de kapalı (askıdayken ad değiştirip iz kaybettirmesin). Son aktiflik
-- `touch_last_active()` ile yazılır, RLS'ye takılmaz.
drop policy "profiles_update_own" on public.profiles;

create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id and (select public.is_active_user()));

-- Askıdaki kişinin profili başkalarına görünmez (Keşfet, teklif, sohbet başlığı). Kendisi ve
-- admin görür.
drop policy "profiles_select_visible" on public.profiles;

create policy "profiles_select_visible" on public.profiles
  for select to authenticated
  using (
    id = (select auth.uid())
    or (select public.is_admin())
    or (
      (suspended_until is null or suspended_until <= now())
      and not public.is_blocked_with(id)
    )
  );

-- Hoca ilanı: admin şikâyet üzerine listeden kaldırabilir; hoca bunu kendisi geri açamaz.
alter table public.coach_profiles add column admin_hidden_at timestamptz;

comment on column public.coach_profiles.admin_hidden_at is 'Admin ilanı kaldırdıysa zamanı; doluyken listede görünmez.';

-- Askıdaki ya da admin'in kaldırdığı ilan görünmez; admin hepsini görür (doğrulama ekranı).
drop policy "coach_profiles_select" on public.coach_profiles;

create policy "coach_profiles_select" on public.coach_profiles
  for select to authenticated
  using (
    user_id = (select auth.uid())
    or (select public.is_admin())
    or (
      is_listed
      and admin_hidden_at is null
      and not public.is_blocked_with(user_id)
      and exists (
        select 1 from public.profiles p
        where p.id = user_id
          and p.role = 'coach'
          and (p.suspended_until is null or p.suspended_until <= now())
      )
    )
  );

-- Hoca sohbeti de aynı koşulla açılır (gövde öncekiyle aynı, yalnızca hoca koşulu genişledi).
create or replace function public.start_coach_conversation(coach uuid, trial boolean default false)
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
    where c.user_id = coach
      and c.is_listed
      and c.admin_hidden_at is null
      and p.role = 'coach'
      and (p.suspended_until is null or p.suspended_until <= now())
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

-- Askıdaki kişi kendi askısını (neden ve bitiş) okur; askı ekranı bunu kullanır.
create function public.my_suspension()
returns table (suspended_until timestamptz, reason text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.suspended_until, pp.suspension_reason
  from public.profiles p
  left join public.profile_private pp on pp.user_id = p.id
  where p.id = (select auth.uid()) and p.suspended_until > now();
$$;

revoke execute on function public.my_suspension() from public, anon;
grant execute on function public.my_suspension() to authenticated;

create function public.admin_suspend_user(target uuid, until timestamptz, reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  clean_reason text := btrim(reason);
begin
  perform public.assert_admin();
  if target = (select auth.uid()) then
    raise exception 'cannot suspend yourself' using errcode = '23514', hint = 'self';
  end if;
  if until is null or until <= now() then
    raise exception 'suspension must end in the future' using errcode = '23514', hint = 'invalid_until';
  end if;
  if clean_reason is null or char_length(clean_reason) not between 3 and 500 then
    raise exception 'a reason is required' using errcode = '23514', hint = 'reason_required';
  end if;

  update public.profiles set suspended_until = until
  where id = target and role <> 'admin';
  if not found then
    raise exception 'user not found' using errcode = 'P0002', hint = 'not_found';
  end if;

  insert into public.profile_private (user_id, suspension_reason)
  values (target, clean_reason)
  on conflict (user_id) do update
    set suspension_reason = excluded.suspension_reason, updated_at = now();

  -- Bekleyen teklifleri ve açık ilanları kapanır; yaklaşan maçları iptal olur (rakip beklemesin).
  update public.match_requests set status = 'cancelled', responded_at = now()
  where from_user = target and status = 'pending';
  update public.matches set status = 'cancelled', cancelled_at = now()
  where status = 'scheduled' and target in (player_a, player_b);
end;
$$;

revoke execute on function public.admin_suspend_user(uuid, timestamptz, text) from public, anon;
grant execute on function public.admin_suspend_user(uuid, timestamptz, text) to authenticated;

create function public.admin_unsuspend_user(target uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.assert_admin();
  update public.profiles set suspended_until = null where id = target;
  if not found then
    raise exception 'user not found' using errcode = 'P0002', hint = 'not_found';
  end if;
  update public.profile_private set suspension_reason = null, updated_at = now()
  where user_id = target;
end;
$$;

revoke execute on function public.admin_unsuspend_user(uuid) from public, anon;
grant execute on function public.admin_unsuspend_user(uuid) to authenticated;

-- Süresi biten askıların izini siler (saatte bir).
create function public.clear_expired_suspensions()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  n integer;
begin
  update public.profile_private pp set suspension_reason = null, updated_at = now()
  from public.profiles p
  where p.id = pp.user_id and p.suspended_until <= now() and pp.suspension_reason is not null;

  update public.profiles set suspended_until = null where suspended_until <= now();
  get diagnostics n = row_count;
  return n;
end;
$$;

revoke execute on function public.clear_expired_suspensions() from public, anon, authenticated;

select cron.schedule(
  'clear-expired-suspensions',
  '29 * * * *',
  $$select public.clear_expired_suspensions()$$
);

-- Admin: özet ve kullanıcılar ----------------------------------------------------

-- Yönetim listesindeki sayılar.
create function public.admin_counts()
returns table (
  open_reports integer,
  pending_coaches integer,
  pending_courts integer,
  disputed_matches integer,
  feedback_7d integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.assert_admin();
  return query select
    (select count(*)::integer from public.reports where status = 'open'),
    (select count(*)::integer from public.coach_profiles where verification_status = 'pending'),
    (select count(*)::integer from public.courts where not is_verified),
    (select count(*)::integer from public.matches where status = 'disputed'),
    (select count(*)::integer from public.feedback where created_at > now() - interval '7 days');
end;
$$;

-- Ada göre kullanıcı arar (en az 2 harf, en fazla 50 sonuç); askıdakiler ve şikâyet sayısıyla.
create function public.admin_users(query text)
returns table (
  user_id uuid,
  full_name text,
  avatar_url text,
  role public.user_role,
  district text,
  elo integer,
  trust_score integer,
  suspended_until timestamptz,
  suspension_reason text,
  open_reports integer,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  pattern text := '%' || replace(replace(replace(btrim(coalesce(query, '')), '\', '\\'), '%', '\%'), '_', '\_') || '%';
begin
  perform public.assert_admin();
  if char_length(btrim(coalesce(query, ''))) < 2 then
    return;
  end if;
  return query
  select p.id, p.full_name, p.avatar_url, p.role, p.district, p.elo, p.trust_score,
    p.suspended_until, pp.suspension_reason,
    (
      select count(*)::integer from public.reports r
      where r.status = 'open' and r.target_type = 'user' and r.target_id = p.id
    ),
    p.created_at
  from public.profiles p
  left join public.profile_private pp on pp.user_id = p.id
  where p.full_name ilike pattern
  order by p.full_name
  limit 50;
end;
$$;

-- Şikâyetler -----------------------------------------------------------------------

alter table public.reports
  add column resolved_by uuid references public.profiles (id) on delete set null,
  add column resolved_at timestamptz,
  add column resolution_note text
    constraint reports_resolution_note_length check (char_length(resolution_note) <= 500),
  -- Kaldırılan içeriğin kopyası (kanıt): {"user_id", "text", "image", "rating"}.
  add column target_snapshot jsonb;

-- Şikâyet edilen içeriğin sahibi ve metni; içerik kaldırıldıysa kopyasından.
create function public.report_target_summary(kind public.report_target, target uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select case kind
    when 'user' then (
      select jsonb_build_object('user_id', p.id, 'text', p.bio) from public.profiles p
      where p.id = target
    )
    when 'coach' then (
      select jsonb_build_object('user_id', c.user_id, 'text', c.headline || E'\n' || c.description)
      from public.coach_profiles c where c.user_id = target
    )
    when 'message' then (
      select jsonb_build_object(
        'user_id', m.sender_id, 'text', m.body, 'image', m.image_path,
        'conversation_id', m.conversation_id
      )
      from public.messages m where m.id = target
    )
    when 'review' then (
      select jsonb_build_object(
        'user_id', v.author_id, 'text', v.comment, 'rating', v.rating, 'coach_id', v.coach_id
      )
      from public.reviews v where v.id = target
    )
  end;
$$;

revoke execute on function public.report_target_summary(public.report_target, uuid)
  from public, anon, authenticated;

create function public.admin_reports(report_status public.report_status default 'open')
returns table (
  report_id uuid,
  target_type public.report_target,
  target_id uuid,
  reason public.report_reason,
  details text,
  status public.report_status,
  created_at timestamptz,
  reporter_id uuid,
  reporter_name text,
  target_user_id uuid,
  target_user_name text,
  target_text text,
  target_image text,
  target_rating integer,
  target_removed boolean,
  target_open_reports integer,
  resolution_note text,
  resolved_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.assert_admin();
  return query
  select r.id, r.target_type, r.target_id, r.reason, r.details, r.status, r.created_at,
    r.reporter_id, rp.full_name,
    (t.summary ->> 'user_id')::uuid, tp.full_name,
    t.summary ->> 'text', t.summary ->> 'image', (t.summary ->> 'rating')::integer,
    r.target_snapshot is not null,
    (
      select count(*)::integer from public.reports x
      where x.target_type = r.target_type and x.target_id = r.target_id and x.status = 'open'
    ),
    r.resolution_note, r.resolved_at
  from public.reports r
  left join public.profiles rp on rp.id = r.reporter_id
  cross join lateral (
    select coalesce(r.target_snapshot, public.report_target_summary(r.target_type, r.target_id))
      as summary
  ) t
  left join public.profiles tp on tp.id = (t.summary ->> 'user_id')::uuid
  where r.status = report_status
  order by case when report_status = 'open' then r.created_at end asc,
    r.updated_at desc
  limit 200;
end;
$$;

-- Hoca ilanını kaldırır ya da geri açar.
create function public.admin_set_coach_hidden(coach uuid, hidden boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.assert_admin();
  update public.coach_profiles
  set admin_hidden_at = case when hidden then coalesce(admin_hidden_at, now()) end
  where user_id = coach;
  if not found then
    raise exception 'coach not found' using errcode = 'P0002', hint = 'not_found';
  end if;
end;
$$;

-- Şikâyeti kapatır. `dismiss`: içerik kalır. `remove`: mesaj ve yorum silinir, hoca ilanı
-- listeden kalkar; kullanıcı şikâyetinde içerik kaldırılmaz (askıya alma ayrı işlem).
-- Aynı hedefin bütün açık şikâyetleri birlikte kapanır.
create function public.admin_resolve_report(report uuid, action text, note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.reports;
  summary jsonb;
  new_status public.report_status;
begin
  perform public.assert_admin();
  if action not in ('dismiss', 'remove') then
    raise exception 'unknown action' using errcode = '22023';
  end if;

  select * into r from public.reports where id = report for update;
  if not found then
    raise exception 'report not found' using errcode = 'P0002', hint = 'not_found';
  end if;
  if r.status <> 'open' then
    raise exception 'report already resolved' using errcode = 'P0001', hint = 'not_open';
  end if;

  new_status := case action when 'dismiss' then 'dismissed' else 'actioned' end;
  summary := public.report_target_summary(r.target_type, r.target_id);

  if action = 'remove' and summary is not null then
    if r.target_type = 'message' then
      -- Bildirim merkezindeki önizleme de gider.
      update public.notifications
      set payload = payload - 'preview'
      where kind = 'message'
        and payload ->> 'conversation_id' = summary ->> 'conversation_id'
        and payload ->> 'preview' = left(summary ->> 'text', 100);
      delete from public.messages where id = r.target_id;
    elsif r.target_type = 'review' then
      delete from public.reviews where id = r.target_id;
    elsif r.target_type = 'coach' then
      perform public.admin_set_coach_hidden(r.target_id, true);
    end if;
  end if;

  update public.reports
  set status = new_status,
      resolved_by = (select auth.uid()),
      resolved_at = now(),
      resolution_note = nullif(btrim(note), ''),
      target_snapshot = case
        when action = 'remove' and target_type in ('message', 'review') then summary
        else target_snapshot
      end
  where target_type = r.target_type and target_id = r.target_id and status = 'open';
end;
$$;

-- Şikâyet edilen mesajın fotoğrafını admin görebilsin (yalnızca şikâyet edilenler).
create function public.admin_can_see_message_image(path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_admin() and exists (
    select 1 from public.reports r
    left join public.messages m on r.target_type = 'message' and m.id = r.target_id
    where r.target_type = 'message'
      and (m.image_path = path or r.target_snapshot ->> 'image' = path)
  );
$$;

revoke execute on function public.admin_can_see_message_image(text) from public, anon;
grant execute on function public.admin_can_see_message_image(text) to authenticated;

create policy "message_images_select_reported_admin" on storage.objects
  for select to authenticated
  using (bucket_id = 'message-images' and public.admin_can_see_message_image(name));

-- Hoca doğrulama ve kort önerileri -------------------------------------------------

create function public.admin_pending_coaches()
returns table (
  user_id uuid,
  full_name text,
  avatar_url text,
  headline text,
  description text,
  districts text[],
  certifications jsonb,
  price_min integer,
  price_max integer,
  verification_requested_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.assert_admin();
  return query
  select c.user_id, p.full_name, p.avatar_url, c.headline, c.description, c.districts,
    c.certifications, c.price_min, c.price_max, c.verification_requested_at
  from public.coach_profiles c
  join public.profiles p on p.id = c.user_id
  where c.verification_status = 'pending'
  order by c.verification_requested_at;
end;
$$;

create function public.admin_pending_courts()
returns table (
  court_id uuid,
  name text,
  address text,
  district text,
  lat double precision,
  lng double precision,
  surfaces public.court_surface[],
  has_indoor boolean,
  has_outdoor boolean,
  court_count smallint,
  phone text,
  website text,
  submission_note text,
  submitted_by uuid,
  submitter_name text,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.assert_admin();
  return query
  select c.id, c.name, c.address, c.district, c.lat, c.lng, c.surfaces, c.has_indoor,
    c.has_outdoor, c.court_count, c.phone, c.website, c.submission_note, c.submitted_by,
    p.full_name, c.created_at
  from public.courts c
  left join public.profiles p on p.id = c.submitted_by
  where not c.is_verified
  order by c.created_at;
end;
$$;

-- Onay: kort listede görünür. Ret: öneri silinir.
create function public.admin_review_court(court uuid, approve boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.assert_admin();
  if approve then
    update public.courts set is_verified = true where id = court and not is_verified;
  else
    delete from public.courts where id = court and not is_verified;
  end if;
  if not found then
    raise exception 'no pending court suggestion' using errcode = 'P0002', hint = 'not_found';
  end if;
end;
$$;

-- İtirazlı maçlar (karar 6) -------------------------------------------------------

create function public.admin_disputed_matches()
returns table (
  match_id uuid,
  type public.match_request_type,
  scheduled_at timestamptz,
  court_name text,
  player_a uuid,
  player_a_name text,
  player_b uuid,
  player_b_name text,
  score jsonb,
  unfinished boolean,
  winner uuid,
  submitted_by uuid,
  submitted_at timestamptz,
  no_show_user uuid,
  dispute_reason text,
  disputed_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.assert_admin();
  return query
  select m.id, m.type, m.scheduled_at, c.name, m.player_a, pa.full_name, m.player_b, pb.full_name,
    m.score, m.unfinished, m.winner, m.submitted_by, m.submitted_at, m.no_show_user,
    m.dispute_reason, m.updated_at
  from public.matches m
  left join public.courts c on c.id = m.court_id
  left join public.profiles pa on pa.id = m.player_a
  left join public.profiles pb on pb.id = m.player_b
  where m.status = 'disputed'
  order by m.updated_at;
end;
$$;

-- Maçın Elo değişimini geri alır: her oyuncunun bugünkü puanından o maçta kazandığı/kaybettiği
-- kadar düşülür (sonraki maçların etkisi korunur) ve geçmiş satırı silinir.
create function public.revert_match_elo(target_match uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  h public.elo_history;
begin
  for h in
    select * from public.elo_history where match_id = target_match order by user_id for update
  loop
    update public.profiles set elo = elo - (h.elo_after - h.elo_before) where id = h.user_id;
  end loop;
  delete from public.elo_history where match_id = target_match;
end;
$$;

revoke execute on function public.revert_match_elo(uuid) from public, anon, authenticated;

-- `confirm`: gönderilen sonuç (ya da gelmeme bildirimi) geçerli, normal onay gibi işler.
-- `void`: maç iptal; Elo işlendiyse geri alınır. Skoru admin düzeltmez.
create function public.admin_resolve_dispute(target_match uuid, outcome text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  m public.matches;
begin
  perform public.assert_admin();
  if outcome not in ('confirm', 'void') then
    raise exception 'unknown outcome' using errcode = '22023';
  end if;

  select * into m from public.matches where id = target_match for update;
  if not found or m.status <> 'disputed' then
    raise exception 'match is not disputed' using errcode = 'P0001', hint = 'not_disputed';
  end if;

  if outcome = 'confirm' then
    update public.matches set status = 'awaiting_result' where id = m.id;
    if m.no_show_user is null then
      perform public.confirm_match_result(m.id, null);
    else
      perform public.finalize_no_show(m.id, null);
    end if;
  else
    perform public.revert_match_elo(m.id);
    update public.matches set status = 'cancelled', cancelled_at = now() where id = m.id;
  end if;
end;
$$;

-- Geri bildirim (karar 9) ---------------------------------------------------------

create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid default auth.uid() references public.profiles (id) on delete set null,
  body text not null
    constraint feedback_body_length check (char_length(btrim(body)) between 5 and 1000),
  app_version text constraint feedback_app_version_length check (char_length(app_version) <= 32),
  platform text constraint feedback_platform_valid check (platform in ('ios', 'android', 'web')),
  created_at timestamptz not null default now()
);

comment on table public.feedback is 'Ayarlar > Geri bildirim; yalnızca admin okur.';

create index feedback_created_idx on public.feedback (created_at desc);
create index feedback_user_idx on public.feedback (user_id, created_at desc);

-- Askıdaki kullanıcı da yazabilir ("Bize yaz"); günde en fazla 5. Kullanıcı geri bildirimleri
-- okuyamadığı için sayım RLS'yi aşmalı (security definer); oturumsuz yazım sınırsız.
create function public.feedback_before_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.body := btrim(new.body);
  if (select auth.uid()) is not null then
    perform pg_advisory_xact_lock(hashtextextended('feedback:' || new.user_id::text, 0));
    if (
      select count(*) from public.feedback
      where user_id = new.user_id and created_at > now() - interval '24 hours'
    ) >= 5 then
      raise exception 'too much feedback today' using errcode = 'P0001', hint = 'rate_limited';
    end if;
  end if;
  return new;
end;
$$;

create trigger feedback_before_insert
  before insert on public.feedback
  for each row execute function public.feedback_before_insert();

revoke execute on function public.feedback_before_insert() from public, anon, authenticated;

revoke all on table public.feedback from anon, authenticated;
grant select on table public.feedback to authenticated;
grant insert (user_id, body, app_version, platform) on table public.feedback to authenticated;
grant all on table public.feedback to service_role;

alter table public.feedback enable row level security;

-- Kullanıcı yalnızca kendi adına yazar.
create policy "feedback_insert_own" on public.feedback
  for insert to authenticated
  with check (user_id = (select auth.uid()));

-- Yalnızca admin okur.
create policy "feedback_select_admin" on public.feedback
  for select to authenticated
  using ((select public.is_admin()));

-- Admin listesi: yazanın adıyla.
create function public.admin_feedback()
returns table (
  feedback_id uuid,
  user_id uuid,
  full_name text,
  body text,
  app_version text,
  platform text,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.assert_admin();
  return query
  select f.id, f.user_id, p.full_name, f.body, f.app_version, f.platform, f.created_at
  from public.feedback f
  left join public.profiles p on p.id = f.user_id
  order by f.created_at desc
  limit 200;
end;
$$;

-- Uygulama ayarları ----------------------------------------------------------------

-- Herkes okur (giriş öncesi sürüm kontrolü için anon da); istemciden yazılmaz.
create table public.app_config (
  key text primary key constraint app_config_key_format check (key ~ '^[a-z][a-z0-9_]{1,59}$'),
  value jsonb not null,
  updated_at timestamptz not null default now()
);

comment on table public.app_config is 'Uygulama ayarları (en düşük sürüm, mağaza adresleri); panelden değişir.';

insert into public.app_config (key, value) values
  ('min_supported_version', '"0.1.0"'),
  ('store_url_ios', 'null'),
  ('store_url_android', 'null'),
  ('monetization_enabled', 'false');

revoke all on table public.app_config from anon, authenticated;
grant select on table public.app_config to anon, authenticated;
grant all on table public.app_config to service_role;

alter table public.app_config enable row level security;

create policy "app_config_select_all" on public.app_config
  for select to anon, authenticated
  using (true);

-- Davet kodu (karar 7) -------------------------------------------------------------

-- 6 karakter; karışan harf ve rakamlar (0/O, 1/I/L) yok.
create function public.generate_invite_code()
returns text
language plpgsql
volatile
set search_path = ''
as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  code text;
begin
  for attempt in 1..20 loop
    code := '';
    for i in 1..6 loop
      code := code || substr(alphabet, 1 + floor(random() * char_length(alphabet))::integer, 1);
    end loop;
    if not exists (select 1 from public.profile_private where invite_code = code) then
      return code;
    end if;
  end loop;
  raise exception 'could not generate an invite code' using errcode = 'P0001';
end;
$$;

revoke execute on function public.generate_invite_code() from public, anon, authenticated;

-- Profil oluşunca gizli satır ve davet kodu da oluşur.
create function public.profiles_after_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profile_private as pp (user_id, invite_code)
  values (new.id, public.generate_invite_code())
  on conflict (user_id) do update
    set invite_code = coalesce(pp.invite_code, excluded.invite_code);
  return null;
end;
$$;

create trigger profiles_after_insert
  after insert on public.profiles
  for each row execute function public.profiles_after_insert();

revoke execute on function public.profiles_after_insert() from public, anon, authenticated;

-- Var olan profiller de kod alır.
do $$
declare
  target uuid;
begin
  for target in
    select p.id from public.profiles p
    left join public.profile_private pp on pp.user_id = p.id
    where pp.invite_code is null
  loop
    insert into public.profile_private (user_id, invite_code)
    values (target, public.generate_invite_code())
    on conflict (user_id) do update set invite_code = excluded.invite_code;
  end loop;
end;
$$;

-- Onboarding'de girilen kod: profil oluştuktan sonra 7 gün içinde, bir kez. Ödül yok.
create function public.redeem_invite_code(code text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
  inviter uuid;
  joined timestamptz;
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  select created_at into joined from public.profiles where id = me;
  if not found then
    raise exception 'finish onboarding first' using errcode = 'P0002', hint = 'no_profile';
  end if;
  if joined < now() - interval '7 days' then
    raise exception 'invite codes are entered when joining' using errcode = 'P0001', hint = 'too_late';
  end if;

  select user_id into inviter from public.profile_private
  where invite_code = upper(btrim(code));
  if inviter is null then
    raise exception 'invite code not found' using errcode = 'P0002', hint = 'not_found';
  end if;
  if inviter = me then
    raise exception 'cannot use your own code' using errcode = '23514', hint = 'self';
  end if;

  update public.profile_private set invited_by = inviter, updated_at = now()
  where user_id = me and invited_by is null;
  if not found then
    raise exception 'an invite code was already used' using errcode = 'P0001', hint = 'already_used';
  end if;
end;
$$;

revoke execute on function public.redeem_invite_code(text) from public, anon;
grant execute on function public.redeem_invite_code(text) to authenticated;

-- Profil kartı: kendi kodun ve getirdiğin kişi sayısı.
create function public.my_invite()
returns table (code text, invited_count integer)
language sql
stable
security definer
set search_path = ''
as $$
  select pp.invite_code,
    (select count(*)::integer from public.profile_private x where x.invited_by = pp.user_id)
  from public.profile_private pp
  where pp.user_id = (select auth.uid());
$$;

revoke execute on function public.my_invite() from public, anon;
grant execute on function public.my_invite() to authenticated;

-- Admin fonksiyonlarının yetkileri ---------------------------------------------------

revoke execute on function public.admin_counts() from public, anon;
revoke execute on function public.admin_users(text) from public, anon;
revoke execute on function public.admin_reports(public.report_status) from public, anon;
revoke execute on function public.admin_set_coach_hidden(uuid, boolean) from public, anon;
revoke execute on function public.admin_resolve_report(uuid, text, text) from public, anon;
revoke execute on function public.admin_pending_coaches() from public, anon;
revoke execute on function public.admin_pending_courts() from public, anon;
revoke execute on function public.admin_review_court(uuid, boolean) from public, anon;
revoke execute on function public.admin_disputed_matches() from public, anon;
revoke execute on function public.admin_resolve_dispute(uuid, text) from public, anon;
revoke execute on function public.admin_feedback() from public, anon;

grant execute on function public.admin_counts() to authenticated, service_role;
grant execute on function public.admin_users(text) to authenticated, service_role;
grant execute on function public.admin_reports(public.report_status) to authenticated, service_role;
grant execute on function public.admin_set_coach_hidden(uuid, boolean) to authenticated, service_role;
grant execute on function public.admin_resolve_report(uuid, text, text) to authenticated, service_role;
grant execute on function public.admin_pending_coaches() to authenticated, service_role;
grant execute on function public.admin_pending_courts() to authenticated, service_role;
grant execute on function public.admin_review_court(uuid, boolean) to authenticated, service_role;
grant execute on function public.admin_disputed_matches() to authenticated, service_role;
grant execute on function public.admin_resolve_dispute(uuid, text) to authenticated, service_role;
grant execute on function public.admin_feedback() to authenticated, service_role;
