-- Coach habits (spec T-289): the coach sets 1 to 3 small daily habits for a
-- client; the client ticks each day they do one. Both can see the ticks.

create table public.coach_habits (
  id uuid primary key default gen_random_uuid(),
  link_id uuid not null references public.coach_clients (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 80),
  created_at timestamptz not null default now()
);
create index coach_habits_link on public.coach_habits (link_id);

create table public.habit_ticks (
  habit_id uuid not null references public.coach_habits (id) on delete cascade,
  done_on date not null,
  primary key (habit_id, done_on)
);

-- True when the signed-in person is the coach of this active link.
create function public.is_link_coach(link uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.coach_clients where id = link and status = 'active' and coach_id = auth.uid())
$$;
-- True when the signed-in person is the client of this habit's active link.
create function public.is_habit_client(habit uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.coach_habits h join public.coach_clients c on c.id = h.link_id
    where h.id = habit and c.status = 'active' and c.client_id = auth.uid()
  )
$$;
revoke execute on function public.is_link_coach(uuid) from public, anon;
revoke execute on function public.is_habit_client(uuid) from public, anon;
grant execute on function public.is_link_coach(uuid) to authenticated;
grant execute on function public.is_habit_client(uuid) to authenticated;

-- At most 3 habits for a client at a time.
create function public.coach_habits_limit() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (select count(*) from public.coach_habits where link_id = new.link_id) >= 3 then
    raise exception 'A client can have 3 habits at most.';
  end if;
  return new;
end
$$;
create trigger coach_habits_limit before insert on public.coach_habits
  for each row execute function public.coach_habits_limit();

alter table public.coach_habits enable row level security;
alter table public.habit_ticks enable row level security;
create policy "read in link" on public.coach_habits for select to authenticated using (public.in_link(link_id));
create policy "coach adds" on public.coach_habits for insert to authenticated with check (public.is_link_coach(link_id));
create policy "coach removes" on public.coach_habits for delete to authenticated using (public.is_link_coach(link_id));
create policy "read in link" on public.habit_ticks for select to authenticated
  using (exists (select 1 from public.coach_habits h where h.id = habit_id and public.in_link(h.link_id)));
create policy "client ticks" on public.habit_ticks for insert to authenticated
  with check (public.is_habit_client(habit_id) and done_on between current_date - 1 and current_date + 1);
create policy "client unticks" on public.habit_ticks for delete to authenticated using (public.is_habit_client(habit_id));

revoke all on public.coach_habits, public.habit_ticks from public, anon, authenticated;
grant select, delete on public.coach_habits to authenticated;
grant insert (link_id, body) on public.coach_habits to authenticated;
grant select, insert, delete on public.habit_ticks to authenticated;

-- The person's data export includes habits and ticks.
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
      join coach_clients c on c.id = x.link_id where me in (c.coach_id, c.client_id)),
    'coach_habits', (select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at), '[]') from coach_habits x
      join coach_clients c on c.id = x.link_id where me in (c.coach_id, c.client_id)),
    'habit_ticks', (select coalesce(jsonb_agg(to_jsonb(x) order by x.done_on), '[]') from habit_ticks x
      join coach_habits h on h.id = x.habit_id join coach_clients c on c.id = h.link_id where me in (c.coach_id, c.client_id))
  ) into result;
  return result;
end
$$;
revoke execute on function public.person_data(uuid) from public, anon, authenticated;
