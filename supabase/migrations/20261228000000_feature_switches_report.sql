-- Feature switches for any feature (T-187), "Download my report" (T-188),
-- and no raw data download (T-189). Spec: specs/T-187-feature-switches-report.md.

-- T-187: one row per feature, key 'feature:<name>'. All start on.
insert into public.app_settings (key, value) values
  ('feature:download my report', 'true'), ('feature:friends', 'true'), ('feature:coach messages', 'true'),
  ('feature:barcode scan', 'true'), ('feature:progress photos', 'true'), ('feature:phone alerts', 'true'),
  ('feature:bring in weights', 'true'), ('feature:share a workout', 'true')
on conflict (key) do nothing;

-- Raises when an owner has switched the feature off.
create function public.need_feature(feature text) returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.switch_on('feature:' || feature) then
    raise exception 'feature is off: %', feature;
  end if;
end
$$;

create or replace function public.admin_set_switch(switch_key text, turn_on boolean, why text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.need_owner();
  if turn_on is null or not (switch_key in ('coach approval', 'new sign-ups', 'food sharing')
    or (switch_key like 'feature:%' and exists (select 1 from public.app_settings where key = switch_key))) then
    raise exception 'switch not valid';
  end if;
  perform public.write_admin_log('set switch', null, why, jsonb_build_object('switch', switch_key, 'on', turn_on));
  update public.app_settings set value = to_jsonb(turn_on), changed_at = now() where key = switch_key;
end
$$;

-- The database refuses new work for a feature that is off.
create function public.feature_guard() returns trigger
language plpgsql as $$
begin
  perform public.need_feature(tg_argv[0]);
  return new;
end
$$;

create trigger friends_on before insert on public.friend_links
  for each row execute function public.feature_guard('friends');
create trigger coach_messages_on before insert on public.chat_messages
  for each row execute function public.feature_guard('coach messages');
create trigger progress_photos_on before insert on public.progress_photos
  for each row execute function public.feature_guard('progress photos');

-- T-188: the report. Totals and averages only, worked out here so the phone
-- never reads every row. `from_day` null means all time.
create function public.my_report(from_day date, to_day date) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
  me uuid := auth.uid();
  result jsonb;
begin
  if me is null then
    raise exception 'not signed in';
  end if;
  perform public.need_feature('download my report');
  if to_day is null or (from_day is not null and from_day > to_day) then
    raise exception 'dates not valid';
  end if;
  with days as (
    select f.logged_on, sum(f.kcal) as kcal, sum(f.protein_g) as protein,
      (select t.kcal from diet_targets t where t.user_id = me and t.starts_on <= f.logged_on order by t.starts_on desc limit 1) as target
    from food_logs f
    where f.user_id = me and f.logged_on <= to_day and (from_day is null or f.logged_on >= from_day)
    group by f.logged_on
  ), sessions as (
    select s.id, s.performed_on from workout_sessions s
    where s.user_id = me and not s.skipped and s.performed_on <= to_day and (from_day is null or s.performed_on >= from_day)
      and exists (select 1 from set_logs x where x.session_id = s.id)
  ), sets as (
    select x.* from set_logs x join sessions s on s.id = x.session_id
  ), weights as (
    select measured_on, weight_kg from weigh_ins
    where user_id = me and measured_on <= to_day and (from_day is null or measured_on >= from_day)
  ), waists as (
    select measured_on, waist_cm from measurements
    where user_id = me and waist_cm is not null and measured_on <= to_day and (from_day is null or measured_on >= from_day)
  )
  select jsonb_build_object(
    'food', jsonb_build_object(
      'days', (select count(*) from days),
      'first_day', (select min(logged_on) from days),
      'avg_kcal', (select round(avg(kcal)) from days),
      'avg_protein', (select round(avg(protein)) from days),
      'days_with_target', (select count(*) from days where target is not null),
      'days_near_target', (select count(*) from days where target is not null and abs(kcal - target) <= target * 0.1),
      'target', (select jsonb_build_object('kcal', t.kcal, 'protein_g', t.protein_g) from diet_targets t
        where t.user_id = me and t.starts_on <= to_day order by t.starts_on desc limit 1),
      'top_foods', (select coalesce(jsonb_agg(jsonb_build_object('name', name, 'times', times) order by times desc, name), '[]')
        from (select food_name as name, count(*) as times from food_logs
          where user_id = me and logged_on <= to_day and (from_day is null or logged_on >= from_day)
          group by food_name order by count(*) desc, food_name limit 5) top)
    ),
    'workouts', jsonb_build_object(
      'count', (select count(*) from sessions),
      'first_day', (select min(performed_on) from sessions),
      'sets', (select count(*) from sets where tag is distinct from 'warmup'),
      'best', (select coalesce(jsonb_agg(jsonb_build_object('exercise_id', exercise_id, 'kg', kg, 'sets', n) order by n desc, exercise_id), '[]')
        from (select exercise_id, max(weight_kg) as kg, count(*) as n from sets
          where tag is distinct from 'warmup' and weight_kg > 0
          group by exercise_id order by count(*) desc, exercise_id limit 5) b)
    ),
    'progress', jsonb_build_object(
      'weigh_ins', (select count(*) from weights),
      'first_weight', (select jsonb_build_object('on', measured_on, 'kg', weight_kg) from weights order by measured_on limit 1),
      'last_weight', (select jsonb_build_object('on', measured_on, 'kg', weight_kg) from weights order by measured_on desc limit 1),
      'first_waist', (select jsonb_build_object('on', measured_on, 'cm', waist_cm) from waists order by measured_on limit 1),
      'last_waist', (select jsonb_build_object('on', measured_on, 'cm', waist_cm) from waists order by measured_on desc limit 1),
      'photos', (select count(*) from progress_photos p
        where p.user_id = me and p.taken_on <= to_day and (from_day is null or p.taken_on >= from_day))
    )
  ) into result;
  return result;
end
$$;

revoke execute on function public.my_report(date, date) from public, anon;
grant execute on function public.my_report(date, date) to authenticated;

-- T-189: no raw download for people. Everything kept about a person stays
-- in person_data, which only owners reach, to answer a summary request
-- (DPDP Act s.11). Each use is in the admin log.
create function public.person_data(person uuid) returns jsonb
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
    'water_logs', (select coalesce(jsonb_agg(to_jsonb(x) order by x.logged_on), '[]') from water_logs x where x.user_id = me)
  ) into result;
  return result;
end
$$;

revoke execute on function public.person_data(uuid) from public, anon, authenticated;

create or replace function public.export_my_data() returns jsonb
language sql stable security definer set search_path = public as $$
  select public.person_data(auth.uid())
$$;
revoke execute on function public.export_my_data() from public, anon, authenticated;

create function public.admin_person_data(person uuid, why text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  perform public.need_owner();
  perform public.write_admin_log('read person data', person, why, '{}'::jsonb);
  return public.person_data(person);
end
$$;
revoke execute on function public.admin_person_data(uuid, text) from public, anon;
grant execute on function public.admin_person_data(uuid, text) to authenticated;

-- Requests can now ask for a summary of your data.
alter table public.data_requests drop constraint data_requests_kind_check;
alter table public.data_requests add constraint data_requests_kind_check check (kind in ('change', 'coach', 'summary'));
-- Anyone may ask for a summary; only the coach ask has an age rule.
drop policy "coach asks from adult people" on public.data_requests;
create policy "coach asks from adult people" on public.data_requests as restrictive for insert to authenticated
  with check (kind in ('change', 'summary') or exists (select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'user' and p.birth_date <= current_date - interval '18 years'));

-- One open summary request a person at a time.
create unique index data_requests_one_summary_ask on public.data_requests (person_id) where kind = 'summary' and status = 'open';
