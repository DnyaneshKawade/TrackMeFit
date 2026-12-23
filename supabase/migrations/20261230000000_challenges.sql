-- Challenges (spec T-216): ready-made goals a person joins, like "Log food
-- 21 days". The phone works out progress and saves it here, so friends who
-- follow them can see how they are doing. Only the challenge and its count
-- are shared, never the food or weight behind it.

insert into public.app_settings (key, value) values ('feature:challenges', 'true')
on conflict (key) do nothing;

create table public.challenge_joins (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  challenge_id text not null check (challenge_id ~ '^[a-z0-9-]{1,40}$'),
  started_on date not null,
  ends_on date not null,
  target smallint not null check (target between 1 and 1000),
  done smallint not null default 0 check (done between 0 and 1000),
  state text not null default 'going' check (state in ('going', 'won', 'ended')),
  updated_at timestamptz not null default now(),
  primary key (user_id, challenge_id, started_on),
  check (ends_on >= started_on and ends_on <= started_on + 90)
);
create index challenge_joins_ends on public.challenge_joins (user_id, ends_on);

alter table public.challenge_joins enable row level security;
revoke all on public.challenge_joins from anon, authenticated;
grant select, insert, update, delete on public.challenge_joins to authenticated;
create policy "own challenges" on public.challenge_joins for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create trigger challenges_on before insert on public.challenge_joins
  for each row execute function public.feature_guard('challenges');

-- Challenges of friends I follow (allowed), still going or ended in the last
-- week. Needs both switches on.
create function public.friend_challenges()
returns table (friend_id uuid, name text, challenge_id text, started_on date, ends_on date, target int, done int, state text)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.need_feature('friends');
  perform public.need_feature('challenges');
  return query
    select j.user_id, coalesce(nullif(split_part(trim(p.full_name), ' ', 1), ''), 'Friend'),
      j.challenge_id, j.started_on, j.ends_on, j.target::int, j.done::int, j.state
    from public.friend_links l
    join public.challenge_joins j on j.user_id = l.followed_id
    join public.profiles p on p.id = j.user_id
    where l.follower_id = auth.uid() and l.status = 'allowed'
      and j.ends_on >= current_date - 7
    order by j.ends_on, j.user_id
    limit 100;
end
$$;
revoke execute on function public.friend_challenges() from public, anon;
grant execute on function public.friend_challenges() to authenticated;

-- The person's data now holds challenges too.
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
    'challenge_joins', (select coalesce(jsonb_agg(to_jsonb(x) order by x.started_on), '[]') from challenge_joins x where x.user_id = me)
  ) into result;
  return result;
end
$$;

revoke execute on function public.person_data(uuid) from public, anon, authenticated;
