-- Friends (spec T-145). A person shares their friend code. Someone who
-- enters it asks to follow them. Only when the person allows it can the
-- follower see their workouts: the day, the workout name and each
-- exercise's sets. Notes, food, weight and photos stay private. Either
-- one can end it at any time.

create table public.friend_codes (
  user_id uuid primary key references auth.users (id) on delete cascade,
  code text not null unique check (code ~ '^[A-Z2-9]{8}$'),
  created_at timestamptz not null default now()
);

create table public.friend_links (
  id uuid primary key default gen_random_uuid(),
  follower_id uuid not null references auth.users (id) on delete cascade,
  followed_id uuid not null references auth.users (id) on delete cascade,
  status text not null default 'asked' check (status in ('asked', 'allowed')),
  created_at timestamptz not null default now(),
  allowed_at timestamptz,
  unique (follower_id, followed_id),
  check (follower_id <> followed_id)
);
create index friend_links_followed on public.friend_links (followed_id, status);

-- Everything goes through the functions below.
alter table public.friend_codes enable row level security;
alter table public.friend_links enable row level security;
revoke all on public.friend_codes, public.friend_links from anon, authenticated;

-- The person's code, made the first time it is asked for. No 0, O, 1 or I.
create function public.my_friend_code() returns text
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  made text;
begin
  if me is null then
    raise exception 'not signed in';
  end if;
  select code into made from public.friend_codes where user_id = me;
  while made is null loop
    made := (select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1), '') from generate_series(1, 8));
    begin
      insert into public.friend_codes (user_id, code) values (me, made);
    exception when unique_violation then
      made := null;
    end;
  end loop;
  return made;
end
$$;

-- Asks to follow the person with this code. Asking twice does nothing new.
create function public.follow_by_code(friend_code text) returns void
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  them uuid;
begin
  if me is null then
    raise exception 'not signed in';
  end if;
  select user_id into them from public.friend_codes where code = upper(regexp_replace(coalesce(friend_code, ''), '[^A-Za-z0-9]', '', 'g'));
  if them is null then
    raise exception 'no such friend code';
  end if;
  if them = me then
    raise exception 'this is your own code';
  end if;
  insert into public.friend_links (follower_id, followed_id) values (me, them) on conflict (follower_id, followed_id) do nothing;
end
$$;

-- The followed person allows an ask, or says no (the ask is removed).
create function public.answer_follow(link uuid, allow boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if allow then
    update public.friend_links set status = 'allowed', allowed_at = now()
      where id = link and followed_id = auth.uid() and status = 'asked';
  else
    delete from public.friend_links where id = link and followed_id = auth.uid() and status = 'asked';
  end if;
  if not found then
    raise exception 'no such ask';
  end if;
end
$$;

-- Either person ends a link: unfollow, or stop someone following.
create function public.end_follow(link uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from public.friend_links where id = link and auth.uid() in (follower_id, followed_id);
  if not found then
    raise exception 'no such friend';
  end if;
end
$$;

-- People I follow and people who follow me (or ask to), with first names.
create function public.my_friends()
returns table (link_id uuid, friend_id uuid, name text, direction text, status text, since timestamptz)
language sql stable security definer set search_path = public as $$
  select l.id, case when l.follower_id = auth.uid() then l.followed_id else l.follower_id end,
    coalesce(nullif(split_part(trim(p.full_name), ' ', 1), ''), 'Friend'),
    case when l.follower_id = auth.uid() then 'following' else 'follower' end,
    l.status, coalesce(l.allowed_at, l.created_at)
  from public.friend_links l
  join public.profiles p on p.id = case when l.follower_id = auth.uid() then l.followed_id else l.follower_id end
  where auth.uid() in (l.follower_id, l.followed_id)
  order by l.status, coalesce(l.allowed_at, l.created_at) desc
$$;

-- A friend's workouts, newest first, only while they allow it. Sets without
-- notes; skipped days are left out. `before` pages back through older ones.
create function public.friend_workouts(friend uuid, before date default null, lim int default 10)
returns table (session_id uuid, performed_on date, name text, sets jsonb)
language plpgsql stable security definer set search_path = public as $$
begin
  if not exists (select 1 from public.friend_links
                 where follower_id = auth.uid() and followed_id = friend and status = 'allowed') then
    raise exception 'not allowed';
  end if;
  return query
    select s.id, s.performed_on, coalesce(d.name, 'Workout'),
      coalesce((select jsonb_agg(jsonb_build_object('exercise_id', x.exercise_id, 'set_index', x.set_index,
          'weight_kg', x.weight_kg, 'reps', x.reps, 'tag', x.tag, 'duration_sec', x.duration_sec, 'distance_km', x.distance_km) order by x.set_index)
        from public.set_logs x where x.session_id = s.id), '[]')
    from public.workout_sessions s
    left join public.plan_days d on d.id = s.plan_day_id
    where s.user_id = friend and not s.skipped and (before is null or s.performed_on < before)
    order by s.performed_on desc, s.id
    limit least(greatest(lim, 1), 30);
end
$$;

revoke execute on function public.my_friend_code(), public.follow_by_code(text), public.answer_follow(uuid, boolean),
  public.end_follow(uuid), public.my_friends(), public.friend_workouts(uuid, date, int) from public, anon;
grant execute on function public.my_friend_code(), public.follow_by_code(text), public.answer_follow(uuid, boolean),
  public.end_follow(uuid), public.my_friends(), public.friend_workouts(uuid, date, int) to authenticated;

-- "Download my data" now holds friend codes and links.
create or replace function public.export_my_data() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  result jsonb;
begin
  if me is null then
    raise exception 'not signed in';
  end if;
  select jsonb_build_object(
    'exported_at', now(),
    'account', (select jsonb_build_object('email', u.email, 'phone', u.phone, 'joined_at', u.created_at) from auth.users u where u.id = me),
    'profiles', (select to_jsonb(x) from profiles x where x.id = me),
    'health_answers', (select to_jsonb(x) from health_answers x where x.user_id = me),
    'user_roles', (select to_jsonb(x) from user_roles x where x.user_id = me),
    'food_logs', (select coalesce(jsonb_agg(to_jsonb(x) order by x.logged_on, x.created_at), '[]') from food_logs x where x.user_id = me),
    'custom_foods', (select coalesce(jsonb_agg(to_jsonb(x) - 'reviewed_by' order by x.created_at), '[]') from custom_foods x where x.owner_id = me),
    'food_reports', (select coalesce(jsonb_agg(to_jsonb(x) - 'closed_by' order by x.created_at), '[]') from food_reports x where x.user_id = me),
    'meal_plans', (select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at), '[]') from meal_plans x where x.user_id = me),
    'diet_targets', (select coalesce(jsonb_agg(to_jsonb(x) order by x.starts_on), '[]') from diet_targets x where x.user_id = me),
    'weigh_ins', (select coalesce(jsonb_agg(to_jsonb(x) order by x.measured_on), '[]') from weigh_ins x where x.user_id = me),
    'measurements', (select coalesce(jsonb_agg(to_jsonb(x) order by x.measured_on), '[]') from measurements x where x.user_id = me),
    'progress_photos', (select coalesce(jsonb_agg(to_jsonb(x) order by x.taken_on), '[]') from progress_photos x where x.user_id = me),
    'workout_plans', (select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at), '[]') from workout_plans x where x.user_id = me),
    'plan_days', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from plan_days x join workout_plans p on p.id = x.plan_id where p.user_id = me),
    'plan_exercises', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from plan_exercises x join plan_days d on d.id = x.day_id
      join workout_plans p on p.id = d.plan_id where p.user_id = me),
    'workout_sessions', (select coalesce(jsonb_agg(to_jsonb(x) order by x.performed_on), '[]') from workout_sessions x where x.user_id = me),
    'set_logs', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from set_logs x join workout_sessions s on s.id = x.session_id where s.user_id = me),
    'muscle_feedback', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from muscle_feedback x join workout_sessions s on s.id = x.session_id where s.user_id = me),
    'custom_exercises', (select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at), '[]') from custom_exercises x where x.owner_id = me),
    'favourite_exercises', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from favourite_exercises x where x.user_id = me),
    'exercise_settings', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from exercise_settings x where x.user_id = me),
    'alert_settings', (select to_jsonb(x) from alert_settings x where x.user_id = me),
    'alerts_sent', (select coalesce(jsonb_agg(to_jsonb(x) order by x.sent_at), '[]') from alerts_sent x where x.user_id = me),
    'push_subscriptions', (select coalesce(jsonb_agg(jsonb_build_object('added_at', x.created_at) order by x.created_at), '[]') from push_subscriptions x where x.user_id = me),
    'check_ins', (select coalesce(jsonb_agg(to_jsonb(x) order by x.week_start), '[]') from check_ins x where x.user_id = me),
    'coach_clients', (select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at), '[]') from coach_clients x where me in (x.coach_id, x.client_id)),
    'chat_messages', (select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at), '[]') from chat_messages x
      join coach_clients c on c.id = x.link_id where me in (c.coach_id, c.client_id)),
    'coach_invites', (select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at), '[]') from coach_invites x where x.coach_id = me),
    'coach_details', (select to_jsonb(x) from coach_details x where x.coach_id = me),
    'coach_certificates', (select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at), '[]') from coach_certificates x where x.coach_id = me),
    'data_requests', (select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at), '[]') from data_requests x where x.person_id = me),
    'feedback', (select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at), '[]') from feedback x where x.person_id = me),
    'set_rule_events', (select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at), '[]') from set_rule_events x where x.user_id = me),
    'friend_codes', (select to_jsonb(x) from friend_codes x where x.user_id = me),
    'friend_links', (select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at), '[]') from friend_links x where me in (x.follower_id, x.followed_id))
  ) into result;
  return result;
end
$$;
