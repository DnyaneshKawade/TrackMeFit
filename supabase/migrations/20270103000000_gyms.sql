-- Gyms (spec T-263): a coach who runs a gym makes it once and shares its
-- code. A member joins with the code. The owner sees, for each member, only
-- their first name, when they joined, the last day they used the app and how
-- many of the last 7 days they used it. Never food, weight, workouts or
-- health answers. The member can leave at any time, and so the link ends.

insert into public.app_settings (key, value) values ('feature:gyms', 'true')
on conflict (key) do nothing;

create table public.gyms (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users (id) on delete cascade,
  name text not null check (length(btrim(name)) between 2 and 60),
  code text not null unique check (code ~ '^[A-Z2-9]{8}$'),
  created_at timestamptz not null default now()
);

-- One gym per person at a time.
create table public.gym_members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  gym_id uuid not null references public.gyms (id) on delete cascade,
  joined_at timestamptz not null default now()
);
create index gym_members_gym on public.gym_members (gym_id);

-- Everything goes through the functions below.
alter table public.gyms enable row level security;
alter table public.gym_members enable row level security;
revoke all on public.gyms, public.gym_members from anon, authenticated;

-- A coach makes their gym, or renames it. Returns the gym's code.
create function public.save_my_gym(gym_name text) returns text
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  made text;
begin
  perform public.need_feature('gyms');
  if me is null or not exists (select 1 from public.profiles where id = me and role = 'coach') then
    raise exception 'only coaches run a gym';
  end if;
  if length(btrim(coalesce(gym_name, ''))) not between 2 and 60 then
    raise exception 'gym name not valid';
  end if;
  update public.gyms set name = btrim(gym_name) where owner_id = me returning code into made;
  while made is null loop
    made := (select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1), '') from generate_series(1, 8));
    begin
      insert into public.gyms (owner_id, name, code) values (me, btrim(gym_name), made);
    exception when unique_violation then
      made := null;
    end;
  end loop;
  return made;
end
$$;

-- The coach's own gym, if any.
create function public.my_gym() returns table (id uuid, name text, code text, members int)
language sql stable security definer set search_path = public as $$
  select g.id, g.name, g.code, (select count(*)::int from public.gym_members m where m.gym_id = g.id)
  from public.gyms g where g.owner_id = auth.uid()
$$;

-- A member joins with a gym's code; joining another gym moves them.
create function public.join_gym(gym_code text) returns text
language plpgsql security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  found_gym public.gyms;
begin
  perform public.need_feature('gyms');
  if me is null then
    raise exception 'not signed in';
  end if;
  select * into found_gym from public.gyms where code = upper(regexp_replace(coalesce(gym_code, ''), '[^A-Za-z0-9]', '', 'g'));
  if found_gym.id is null then
    raise exception 'no such gym code';
  end if;
  if found_gym.owner_id = me then
    raise exception 'this is your own gym';
  end if;
  insert into public.gym_members (user_id, gym_id) values (me, found_gym.id)
    on conflict (user_id) do update set gym_id = excluded.gym_id, joined_at = now()
    where public.gym_members.gym_id <> excluded.gym_id;
  return found_gym.name;
end
$$;

-- The gym the person belongs to, by name.
create function public.my_gym_membership() returns table (name text, joined_at timestamptz)
language sql stable security definer set search_path = public as $$
  select g.name, m.joined_at from public.gym_members m join public.gyms g on g.id = m.gym_id where m.user_id = auth.uid()
$$;

-- The member leaves; nothing stays with the gym.
create function public.leave_gym() returns void
language sql security definer set search_path = public as $$
  delete from public.gym_members where user_id = auth.uid()
$$;

-- The owner removes a member from their gym.
create function public.remove_gym_member(member uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  delete from public.gym_members m using public.gyms g
    where m.user_id = member and g.id = m.gym_id and g.owner_id = auth.uid();
  if not found then
    raise exception 'not your member';
  end if;
end
$$;

-- The owner's dashboard: use of the app only, never health data. One query
-- for all members; each part uses its table's (user_id, date) index.
create function public.gym_dashboard()
returns table (member_id uuid, name text, joined_at timestamptz, last_active date, active_days int)
language sql stable security definer set search_path = public as $$
  with mine as (
    select m.user_id, m.joined_at from public.gym_members m join public.gyms g on g.id = m.gym_id where g.owner_id = auth.uid()
  ),
  days as (
    select f.user_id, f.logged_on as d from public.food_logs f join mine using (user_id) where f.logged_on > current_date - 60
    union
    select w.user_id, w.performed_on from public.workout_sessions w join mine using (user_id) where not w.skipped and w.performed_on > current_date - 60
    union
    select i.user_id, i.measured_on from public.weigh_ins i join mine using (user_id) where i.measured_on > current_date - 60
  )
  select mine.user_id,
    coalesce(nullif(split_part(trim(p.full_name), ' ', 1), ''), 'Member'),
    mine.joined_at,
    (select max(d) from days where days.user_id = mine.user_id),
    (select count(*)::int from days where days.user_id = mine.user_id and d > current_date - 7 and d <= current_date)
  from mine join public.profiles p on p.id = mine.user_id
  order by 2
$$;

revoke execute on function public.save_my_gym(text), public.my_gym(), public.join_gym(text), public.my_gym_membership(),
  public.leave_gym(), public.remove_gym_member(uuid), public.gym_dashboard() from public, anon;
grant execute on function public.save_my_gym(text), public.my_gym(), public.join_gym(text), public.my_gym_membership(),
  public.leave_gym(), public.remove_gym_member(uuid), public.gym_dashboard() to authenticated;

-- "Download my data" and data requests now hold gyms and gym membership.
create or replace function public.person_data(person uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  me uuid := person;
  result jsonb;
begin
  if me is null then
    raise exception 'no person';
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
    'friend_links', (select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at), '[]') from friend_links x where me in (x.follower_id, x.followed_id)),
    'water_logs', (select coalesce(jsonb_agg(to_jsonb(x) order by x.logged_on), '[]') from water_logs x where x.user_id = me),
    'workout_cheers', (select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at), '[]') from workout_cheers x
      join workout_sessions w on w.id = x.session_id where me in (x.cheerer_id, w.user_id)),
    'challenge_joins', (select coalesce(jsonb_agg(to_jsonb(x) order by x.started_on), '[]') from challenge_joins x where x.user_id = me),
    'gyms', (select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at), '[]') from gyms x where x.owner_id = me),
    'gym_members', (select to_jsonb(x) from gym_members x where x.user_id = me)
  ) into result;
  return result;
end
$$;

revoke execute on function public.person_data(uuid) from public, anon, authenticated;
