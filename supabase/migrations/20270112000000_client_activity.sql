-- Four weeks of activity per active client, for the drop-off radar (spec
-- T-294). One row per client in one call: days with food and workouts in
-- each of the last 4 weeks (this week first), the last check-in, and when
-- coaching started. Runs with the coach's own rights, so the privacy rules
-- still decide what is counted. Uses the food_logs and workout_sessions
-- (user, day) indexes.
create function public.client_activity(p_today date) returns table (
  link_id uuid,
  client_id uuid,
  coached_since date,
  food_weeks int[],
  workout_weeks int[],
  last_check_in date
)
language sql stable security invoker set search_path = public as $$
  select
    c.id, c.client_id, c.created_at::date,
    array(
      select (select count(distinct f.logged_on)::int from food_logs f
              where f.user_id = c.client_id and f.logged_on between p_today - 7 * w - 6 and p_today - 7 * w)
      from generate_series(0, 3) w order by w
    ),
    array(
      select (select count(distinct s.performed_on)::int from workout_sessions s
              where s.user_id = c.client_id and s.performed_on between p_today - 7 * w - 6 and p_today - 7 * w)
      from generate_series(0, 3) w order by w
    ),
    (select max(ci.week_start) from check_ins ci where ci.user_id = c.client_id)
  from coach_clients c
  where c.coach_id = (select auth.uid()) and c.status = 'active'
$$;

revoke execute on function public.client_activity(date) from public, anon;
grant execute on function public.client_activity(date) to authenticated;
