-- Friends' feed and cheers (T-215). People see the workouts of friends who
-- allowed them, newest first, and can cheer a workout with one tap. The owner
-- sees who cheered. Only workouts, never food, weight or photos.

create table public.workout_cheers (
  session_id uuid not null references public.workout_sessions (id) on delete cascade,
  cheerer_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (session_id, cheerer_id)
);
create index workout_cheers_cheerer on public.workout_cheers (cheerer_id);
alter table public.workout_cheers enable row level security;
revoke all on public.workout_cheers from anon, authenticated;

create trigger cheers_on before insert on public.workout_cheers
  for each row execute function public.feature_guard('friends');

-- Workouts of everyone I follow (allowed), newest first, with sets counted
-- and up to 3 exercises named. One query, paged by date.
create function public.friend_feed(before date default null, lim int default 20)
returns table (session_id uuid, friend_id uuid, name text, performed_on date, title text,
  set_count int, exercise_ids text[], cheers int, cheered boolean)
language sql stable security definer set search_path = public as $$
  select s.id, s.user_id,
    coalesce(nullif(split_part(trim(p.full_name), ' ', 1), ''), 'Friend'),
    s.performed_on, coalesce(d.name, 'Workout'),
    (select count(*)::int from public.set_logs x where x.session_id = s.id),
    (select array_agg(e.exercise_id order by e.first) from (
       select x.exercise_id, min(x.set_index) as first from public.set_logs x
       where x.session_id = s.id group by x.exercise_id order by first limit 3) e),
    (select count(*)::int from public.workout_cheers c where c.session_id = s.id),
    exists (select 1 from public.workout_cheers c where c.session_id = s.id and c.cheerer_id = auth.uid())
  from public.friend_links l
  join public.workout_sessions s on s.user_id = l.followed_id
  join public.profiles p on p.id = s.user_id
  left join public.plan_days d on d.id = s.plan_day_id
  where l.follower_id = auth.uid() and l.status = 'allowed'
    and not s.skipped
    and (before is null or s.performed_on < before)
    and exists (select 1 from public.set_logs x where x.session_id = s.id)
  order by s.performed_on desc, s.id
  limit least(greatest(lim, 1), 50)
$$;

-- Cheer a friend's workout. Only someone allowed to see it can cheer it.
create function public.cheer_workout(session uuid, cheer boolean default true) returns void
language plpgsql security definer set search_path = public as $$
declare
  owner uuid;
begin
  if auth.uid() is null then
    raise exception 'not signed in';
  end if;
  select user_id into owner from public.workout_sessions where id = session and not skipped;
  if owner is null or not exists (select 1 from public.friend_links
      where follower_id = auth.uid() and followed_id = owner and status = 'allowed') then
    raise exception 'not allowed';
  end if;
  if cheer then
    insert into public.workout_cheers (session_id, cheerer_id) values (session, auth.uid())
      on conflict (session_id, cheerer_id) do nothing;
  else
    delete from public.workout_cheers where session_id = session and cheerer_id = auth.uid();
  end if;
end
$$;

-- Who cheered my workouts lately, newest first.
create function public.my_cheers(lim int default 20)
returns table (name text, performed_on date, title text, cheered_at timestamptz)
language sql stable security definer set search_path = public as $$
  select coalesce(nullif(split_part(trim(p.full_name), ' ', 1), ''), 'Friend'),
    s.performed_on, coalesce(d.name, 'Workout'), c.created_at
  from public.workout_sessions s
  join public.workout_cheers c on c.session_id = s.id
  join public.profiles p on p.id = c.cheerer_id
  left join public.plan_days d on d.id = s.plan_day_id
  where s.user_id = auth.uid()
  order by c.created_at desc
  limit least(greatest(lim, 1), 50)
$$;

revoke all on function public.friend_feed(date, int), public.cheer_workout(uuid, boolean), public.my_cheers(int) from public, anon;
grant execute on function public.friend_feed(date, int), public.cheer_workout(uuid, boolean), public.my_cheers(int) to authenticated;

-- T-215: the person's data now includes cheers they gave and got.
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
      join workout_sessions w on w.id = x.session_id where me in (x.cheerer_id, w.user_id))
  ) into result;
  return result;
end
$$;

revoke execute on function public.person_data(uuid) from public, anon, authenticated;
