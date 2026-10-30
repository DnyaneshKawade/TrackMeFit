-- The owners' Today page (spec T-042c): today's numbers at a glance, and
-- safety alerts. Owners only, with the second step.

-- Today's numbers. "Active" means food, a workout or a weigh-in logged for
-- that day. Space is checked against the free plan (500 MB database, 1 GB files).
create function public.admin_today()
returns table (joined_today int, joined_week int, active_today int, active_week int, coaches_waiting int,
  open_requests int, open_food_reports int, foods_waiting int, database_mb numeric, files_mb numeric)
language plpgsql stable security definer set search_path = public as $$
declare
  files_bytes bigint := 0;
begin
  perform public.need_owner();
  -- Supabase keeps each file's size in storage.objects.metadata.
  if exists (select 1 from information_schema.columns where table_schema = 'storage' and table_name = 'objects' and column_name = 'metadata') then
    execute 'select coalesce(sum((metadata ->> ''size'')::bigint), 0) from storage.objects' into files_bytes;
  end if;
  return query
    with active as (
      select user_id, logged_on as day from public.food_logs where logged_on > current_date - 7
      union select user_id, performed_on from public.workout_sessions where performed_on > current_date - 7
      union select user_id, measured_on from public.weigh_ins where measured_on > current_date - 7
    )
    select
      (select count(*)::int from auth.users where created_at >= current_date),
      (select count(*)::int from auth.users where created_at >= current_date - 6),
      (select count(distinct user_id)::int from active where day = current_date),
      (select count(distinct user_id)::int from active),
      (select count(*)::int from public.profiles where role = 'coach' and coach_status in ('waiting', 'needs more')),
      (select count(*)::int from public.data_requests where status = 'open'),
      (select count(*)::int from public.food_reports where status = 'open'),
      (select count(*)::int from public.custom_foods where share = 'waiting'),
      round(pg_database_size(current_database()) / 1048576.0, 1),
      round(files_bytes / 1048576.0, 1);
end
$$;

-- Safety alerts:
-- 'low target': the newest calorie target was set by someone else (a coach)
--   and is under 1,200 calories.
-- 'fast loss': average weight fell more than 1% each week, 3 weeks running.
-- 'under 18': joined in the last 30 days and is under 18.
create function public.admin_safety_alerts()
returns table (kind text, person_id uuid, person text, email text, coach_id uuid, coach text, kcal int,
  weekly_loss numeric, age int, parent_ok boolean, since date)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.need_owner();
  return query
    with coach_of as (
      select distinct on (c.client_id) c.client_id, c.coach_id
      from public.coach_clients c where c.status = 'active'
      order by c.client_id, c.created_at desc
    ), latest_target as (
      select distinct on (t.user_id) t.user_id, t.kcal, t.set_by, t.starts_on
      from public.diet_targets t
      where t.starts_on <= current_date
      order by t.user_id, t.starts_on desc, t.created_at desc
    ), weeks as (
      select w.user_id, ((current_date - w.measured_on) / 7) as wk, avg(w.weight_kg) as kg
      from public.weigh_ins w
      where w.measured_on > current_date - 28
      group by w.user_id, (current_date - w.measured_on) / 7
    ), drops as (
      -- wk 0 is this week, wk 3 is 3 weeks ago.
      select w0.user_id,
        least((w1.kg - w0.kg) / w1.kg, (w2.kg - w1.kg) / w2.kg, (w3.kg - w2.kg) / w3.kg) as least_drop,
        (w3.kg - w0.kg) / w3.kg / 3 as avg_drop
      from weeks w0
      join weeks w1 on w1.user_id = w0.user_id and w1.wk = 1
      join weeks w2 on w2.user_id = w0.user_id and w2.wk = 2
      join weeks w3 on w3.user_id = w0.user_id and w3.wk = 3
      where w0.wk = 0
    ), found as (
      select 'low target'::text as kind, t.user_id as person_id, t.set_by as coach_id, t.kcal, null::numeric as weekly_loss, t.starts_on as since
      from latest_target t
      where t.kcal < 1200 and t.set_by is not null and t.set_by <> t.user_id
      union all
      select 'fast loss', d.user_id, co.coach_id, null, round(d.avg_drop * 100, 1), current_date - 21
      from drops d left join coach_of co on co.client_id = d.user_id
      where d.least_drop > 0.01
      union all
      select 'under 18', p.id, co.coach_id, null, null, u.created_at::date
      from public.profiles p
      join auth.users u on u.id = p.id
      left join coach_of co on co.client_id = p.id
      where p.birth_date > current_date - interval '18 years' and u.created_at >= current_date - 30
    )
    select f.kind, f.person_id, coalesce(nullif(p.full_name, ''), u.email::text), u.email::text,
      f.coach_id, coalesce(nullif(cp.full_name, ''), cu.email::text), f.kcal, f.weekly_loss,
      extract(year from age(current_date, p.birth_date))::int,
      p.parent_ok_at is not null, f.since
    from found f
    join public.profiles p on p.id = f.person_id
    join auth.users u on u.id = f.person_id
    left join public.profiles cp on cp.id = f.coach_id
    left join auth.users cu on cu.id = f.coach_id
    order by case f.kind when 'low target' then 1 when 'fast loss' then 2 else 3 end, f.since desc;
end
$$;

revoke execute on function public.admin_today(), public.admin_safety_alerts() from public, anon;
grant execute on function public.admin_today(), public.admin_safety_alerts() to authenticated;
