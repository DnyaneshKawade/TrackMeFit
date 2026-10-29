-- Measure our own set rules (spec T-178). After each workout, the app saves
-- which rule of the set table decided for each trained muscle, whether the
-- person applied it, and whether they were stronger than last time. The next
-- row for the same muscle shows how the rule did. Owners see counts per rule
-- only; no person is named.

create table public.set_rule_events (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.workout_sessions (id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  muscle text not null check (muscle ~ '^[a-zA-Z]{2,20}$'),
  rule text not null check (rule ~ '^[a-zA-Z]{2,30}$'),
  sets_before numeric(4, 1) not null check (sets_before between 0 and 100),
  change smallint not null check (change between -10 and 10),
  performance text not null check (performance in ('up', 'same', 'down')),
  applied boolean not null,
  created_at timestamptz not null default now(),
  unique (session_id, muscle)
);
-- The next row for the same person and muscle, for the owners' counts.
create index set_rule_events_person on public.set_rule_events (user_id, muscle, created_at);
create index set_rule_events_newest on public.set_rule_events (created_at);

alter table public.set_rule_events enable row level security;
revoke all on public.set_rule_events from anon, authenticated;
grant select, insert (session_id, muscle, rule, sets_before, change, performance, applied) on public.set_rule_events to authenticated;
create policy "own rule events" on public.set_rule_events for select to authenticated using (user_id = auth.uid());
create policy "save for your own workout" on public.set_rule_events for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.workout_sessions s where s.id = session_id and s.user_id = auth.uid()));

-- Owners: for each rule in the last `days` days, how often it decided, how
-- often people applied it, and, for applied ones with a later workout for
-- that muscle, whether they were stronger, the same or weaker next time.
-- Counts only.
create function public.admin_rules(days int default 90)
returns table (rule text, fired int, applied int, next_up int, next_same int, next_down int)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.need_owner();
  return query
    with recent as (
      select e.rule, e.applied,
        lead(e.performance) over (partition by e.user_id, e.muscle order by e.created_at) as next
      from public.set_rule_events e
      where e.created_at >= now() - make_interval(days => least(greatest(days, 1), 365))
    )
    select r.rule, count(*)::int, count(*) filter (where r.applied)::int,
      count(*) filter (where r.applied and r.next = 'up')::int,
      count(*) filter (where r.applied and r.next = 'same')::int,
      count(*) filter (where r.applied and r.next = 'down')::int
    from recent r
    group by r.rule
    order by count(*) desc, r.rule;
end
$$;

revoke execute on function public.admin_rules(int) from public, anon;
grant execute on function public.admin_rules(int) to authenticated;

-- "Download my data" now holds rule events too.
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
    'feedback', (select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at), '[]') from feedback x where x.person_id = me),
    'set_rule_events', (select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at), '[]') from set_rule_events x where x.user_id = me)
  ) into result;
  return result;
end
$$;

