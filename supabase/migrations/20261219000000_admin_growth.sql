-- The owners' Growth page (spec T-042c2). Counts only: no person is named.
-- Steps for people who joined in the last `days` days (India time), and how
-- many of everyone use meal plans, photos, coaches and friends.

create function public.admin_growth(days int default 30)
returns table (joined int, set_up int, logged_food int, logged_workout int, logged_weight int, reached_week_2 int,
  back_week_2 int, people int, meal_plans int, photos int, coached int, friends int)
language plpgsql stable security definer set search_path = public as $$
declare
  today date := (now() + interval '5 hours 30 minutes')::date;
begin
  perform public.need_owner();
  return query
    with everyone as (
      select u.id, (u.created_at + interval '5 hours 30 minutes')::date as day, p.birth_date
      from auth.users u
      join public.profiles p on p.id = u.id and p.role = 'user'
    ), recent as (
      select * from everyone where day > today - least(greatest(days, 1), 365)
    ), active as (
      select f.user_id, f.logged_on as day from public.food_logs f join recent r on r.id = f.user_id
      union
      select s.user_id, s.performed_on from public.workout_sessions s join recent r on r.id = s.user_id where not s.skipped
      union
      select w.user_id, w.measured_on from public.weigh_ins w join recent r on r.id = w.user_id
    )
    select
      (select count(*)::int from recent),
      (select count(*)::int from recent where birth_date is not null),
      (select count(*)::int from recent r where exists (select 1 from public.food_logs f where f.user_id = r.id)),
      (select count(*)::int from recent r where exists (select 1 from public.workout_sessions s where s.user_id = r.id and not s.skipped)),
      (select count(*)::int from recent r where exists (select 1 from public.weigh_ins w where w.user_id = r.id)),
      (select count(*)::int from recent r where r.day + 13 < today),
      (select count(*)::int from recent r where r.day + 13 < today
        and exists (select 1 from active a where a.user_id = r.id and a.day between r.day + 7 and r.day + 13)),
      (select count(*)::int from everyone),
      (select count(distinct m.user_id)::int from public.meal_plans m join everyone e on e.id = m.user_id),
      (select count(distinct x.user_id)::int from public.progress_photos x join everyone e on e.id = x.user_id),
      (select count(distinct c.client_id)::int from public.coach_clients c join everyone e on e.id = c.client_id where c.status = 'active'),
      (select count(distinct l.follower_id)::int from public.friend_links l join everyone e on e.id = l.follower_id where l.status = 'allowed');
end
$$;

revoke execute on function public.admin_growth(int) from public, anon;
grant execute on function public.admin_growth(int) to authenticated;
