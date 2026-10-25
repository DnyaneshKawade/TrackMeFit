-- Feedback and "who comes back" for the real-user test (spec T-140a).
-- People send a short note from Me. Owners read the notes, newest first,
-- and see how many people come back in their second and fourth week.

create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('problem', 'idea', 'other')),
  note text not null check (length(trim(note)) between 1 and 1000),
  created_at timestamptz not null default now()
);
-- The owners' list, newest first, 50 at a time.
create index feedback_newest on public.feedback (created_at desc, id desc);
create index feedback_person on public.feedback (person_id, created_at desc);

alter table public.feedback enable row level security;
revoke all on public.feedback from anon, authenticated;
grant select, insert (kind, note) on public.feedback to authenticated;
create policy "own feedback" on public.feedback for select to authenticated using (person_id = auth.uid());
create policy "send for yourself" on public.feedback for insert to authenticated with check (person_id = auth.uid());

-- Owners: feedback newest first, 50 at a time; "after" is the last row shown.
create function public.admin_feedback(after_at timestamptz default null, after_id uuid default null, lim int default 50)
returns table (id uuid, person_id uuid, email text, name text, kind text, note text, created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.need_owner();
  return query
    select f.id, f.person_id, u.email::text, coalesce(p.full_name, '')::text, f.kind, f.note, f.created_at
    from public.feedback f
    join auth.users u on u.id = f.person_id
    left join public.profiles p on p.id = f.person_id
    where after_at is null or (f.created_at, f.id) < (after_at, coalesce(after_id, 'ffffffff-ffff-ffff-ffff-ffffffffffff'::uuid))
    order by f.created_at desc, f.id desc
    limit least(greatest(lim, 1), 100);
end
$$;

-- Owners: for each week people joined (Monday, India time), how many joined,
-- and how many came back in their week 2 (days 7 to 13) and week 4 (days 21
-- to 27). Coming back is any food, workout or weigh-in on that day. "Reached"
-- counts people whose week has fully passed, so a new week isn't a zero.
-- Counts only; no person is named.
create function public.admin_come_back(weeks int default 8)
returns table (week_start date, joined int, reached_2 int, back_2 int, reached_4 int, back_4 int)
language plpgsql stable security definer set search_path = public as $$
declare
  today date := (now() + interval '5 hours 30 minutes')::date;
  first_week date := date_trunc('week', today)::date - 7 * (least(greatest(weeks, 1), 52) - 1);
begin
  perform public.need_owner();
  return query
    with joined as (
      select u.id, (u.created_at + interval '5 hours 30 minutes')::date as day
      from auth.users u
      join public.profiles p on p.id = u.id and p.role = 'user'
      where (u.created_at + interval '5 hours 30 minutes')::date >= first_week
    ),
    active as (
      select f.user_id, f.logged_on as day from public.food_logs f join joined j on j.id = f.user_id where f.logged_on >= j.day + 7
      union
      select s.user_id, s.performed_on from public.workout_sessions s join joined j on j.id = s.user_id where s.performed_on >= j.day + 7
      union
      select w.user_id, w.measured_on from public.weigh_ins w join joined j on j.id = w.user_id where w.measured_on >= j.day + 7
    ),
    people as (
      select j.day,
        j.day + 13 < today as r2,
        exists (select 1 from active a where a.user_id = j.id and a.day between j.day + 7 and j.day + 13) as b2,
        j.day + 27 < today as r4,
        exists (select 1 from active a where a.user_id = j.id and a.day between j.day + 21 and j.day + 27) as b4
      from joined j
    )
    select date_trunc('week', x.day)::date, count(*)::int,
      count(*) filter (where x.r2)::int, count(*) filter (where x.r2 and x.b2)::int,
      count(*) filter (where x.r4)::int, count(*) filter (where x.r4 and x.b4)::int
    from people x
    group by 1
    order by 1 desc;
end
$$;

revoke execute on function public.admin_feedback(timestamptz, uuid, int), public.admin_come_back(int) from public, anon;
grant execute on function public.admin_feedback(timestamptz, uuid, int), public.admin_come_back(int) to authenticated;

-- "Download my data" now holds feedback too.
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
    'custom_foods', (select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at), '[]') from custom_foods x where x.owner_id = me),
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
    'feedback', (select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at), '[]') from feedback x where x.person_id = me)
  ) into result;
  return result;
end
$$;

