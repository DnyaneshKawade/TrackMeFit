-- Automatic coach messages (spec T-287). A coach turns on a rule, such as
-- "no food logged for 2 days", with their own words. Once a day the server
-- sends that message in the coach's name to each client the rule fits.
-- Never more than one message a day to a client, and never if the coach
-- already wrote to them in the last 20 hours.

create table public.coach_nudges (
  coach_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('welcome', 'no-food', 'no-workout', 'no-weigh')),
  is_on boolean not null default true,
  body text not null check (length(btrim(body)) between 1 and 300),
  updated_at timestamptz not null default now(),
  primary key (coach_id, kind)
);

alter table public.coach_nudges enable row level security;
create policy "own nudges" on public.coach_nudges for all to authenticated
  using (coach_id = auth.uid()) with check (coach_id = auth.uid());
revoke all on public.coach_nudges from anon, authenticated;
grant select, insert, update, delete on public.coach_nudges to authenticated;

-- Marks a message the server sent for a rule. People can't set it, because
-- they may only insert link_id and body.
alter table public.chat_messages add column auto boolean not null default false;

-- What was sent, so a rule sends once a week at most (welcome only once).
create table public.coach_nudges_sent (
  link_id uuid not null references public.coach_clients (id) on delete cascade,
  kind text not null,
  sent_on date not null,
  primary key (link_id, kind, sent_on)
);
alter table public.coach_nudges_sent enable row level security;
create policy "coach reads own sent" on public.coach_nudges_sent for select to authenticated
  using (exists (select 1 from public.coach_clients c where c.id = link_id and c.coach_id = auth.uid()));
revoke all on public.coach_nudges_sent from anon, authenticated;
grant select on public.coach_nudges_sent to authenticated;

-- Sends today's automatic messages and returns how many went out.
create function public.run_coach_nudges(p_today date) returns int
language plpgsql security definer set search_path = public as $$
declare
  r record;
  sent int := 0;
begin
  for r in
    select distinct on (c.id) c.id as link_id, c.coach_id, n.kind, n.body,
      split_part(coalesce(nullif(btrim(p.full_name), ''), 'there'), ' ', 1) as first
    from coach_clients c
    join profiles p on p.id = c.client_id
    join coach_nudges n on n.coach_id = c.coach_id and n.is_on
    where c.status = 'active'
      -- The coach wrote in the last 20 hours: they are already talking.
      and not exists (select 1 from chat_messages m where m.link_id = c.id and m.sender_id = c.coach_id and not m.auto and m.created_at > now() - interval '20 hours')
      -- One automatic message a day at most.
      and not exists (select 1 from coach_nudges_sent s where s.link_id = c.id and s.sent_on = p_today)
      -- The same rule at most once a week; a welcome only once.
      and not exists (select 1 from coach_nudges_sent s where s.link_id = c.id and s.kind = n.kind
        and (n.kind = 'welcome' or s.sent_on > p_today - 7))
      and case n.kind
        when 'welcome' then true
        when 'no-food' then c.created_at::date <= p_today - 2
          and coalesce((select max(f.logged_on) from food_logs f where f.user_id = c.client_id), '-infinity') <= p_today - 2
        when 'no-workout' then coalesce(p.training_days, 0) > 0 and c.created_at::date <= p_today - 4
          and coalesce((select max(w.performed_on) from workout_sessions w where w.user_id = c.client_id), '-infinity') <= p_today - 4
        when 'no-weigh' then c.created_at::date <= p_today - 7
          and coalesce((select max(w.measured_on) from weigh_ins w where w.user_id = c.client_id), '-infinity') <= p_today - 7
      end
    order by c.id, array_position(array['welcome', 'no-food', 'no-workout', 'no-weigh'], n.kind)
  loop
    insert into chat_messages (link_id, sender_id, body, auto) values (r.link_id, r.coach_id, replace(r.body, '{name}', r.first), true);
    insert into coach_nudges_sent (link_id, kind, sent_on) values (r.link_id, r.kind, p_today);
    sent := sent + 1;
  end loop;
  return sent;
end
$$;
revoke all on function public.run_coach_nudges(date) from public, anon, authenticated;
grant execute on function public.run_coach_nudges(date) to service_role;

-- Run it every morning at 10 am India time, where the timer is switched on.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('coach-nudges', '30 4 * * *', $job$select public.run_coach_nudges((now() at time zone 'Asia/Kolkata')::date)$job$);
  end if;
end
$$;


-- The person's data export includes their automatic message rules and sends.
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
    'gym_members', (select to_jsonb(x) from gym_members x where x.user_id = me),
    'coach_nudges', (select coalesce(jsonb_agg(to_jsonb(x) order by x.kind), '[]') from coach_nudges x where x.coach_id = me),
    'coach_nudges_sent', (select coalesce(jsonb_agg(to_jsonb(x) order by x.sent_on), '[]') from coach_nudges_sent x
      join coach_clients c on c.id = x.link_id where me in (c.coach_id, c.client_id))
  ) into result;
  return result;
end
$$;
revoke execute on function public.person_data(uuid) from public, anon, authenticated;
