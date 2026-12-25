-- Shareable result card (spec T-292): the coach asks to share a client's
-- result as exact words; the client says yes or no. No name, no photo.

create table public.result_shares (
  id uuid primary key default gen_random_uuid(),
  link_id uuid not null references public.coach_clients (id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 200),
  status text not null default 'asked' check (status in ('asked', 'yes', 'no')),
  created_at timestamptz not null default now(),
  answered_at timestamptz
);
create index result_shares_link on public.result_shares (link_id, created_at desc);

alter table public.result_shares enable row level security;
create policy "read in link" on public.result_shares for select to authenticated using (public.in_link(link_id));
create policy "coach asks" on public.result_shares for insert to authenticated
  with check (public.is_link_coach(link_id) and status = 'asked');
create policy "coach removes" on public.result_shares for delete to authenticated using (public.is_link_coach(link_id));
create policy "client answers" on public.result_shares for update to authenticated
  using (public.is_link_client(link_id) and status = 'asked')
  with check (public.is_link_client(link_id) and status in ('yes', 'no'));
revoke all on public.result_shares from public, anon, authenticated;
grant select, delete on public.result_shares to authenticated;
grant insert (link_id, body) on public.result_shares to authenticated;
grant update (status, answered_at) on public.result_shares to authenticated;

-- The person's data export includes share requests.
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
      join coach_habits h on h.id = x.habit_id join coach_clients c on c.id = h.link_id where me in (c.coach_id, c.client_id)),
    'coach_pay_settings', (select to_jsonb(x) from coach_pay_settings x where x.coach_id = me),
    'coach_payments', (select coalesce(jsonb_agg(to_jsonb(x) order by x.paid_on), '[]') from coach_payments x
      join coach_clients c on c.id = x.link_id where me in (c.coach_id, c.client_id)),
    'group_members', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from group_members x
      join coach_clients c on c.id = x.link_id where me in (c.coach_id, c.client_id)),
    'result_shares', (select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at), '[]') from result_shares x
      join coach_clients c on c.id = x.link_id where me in (c.coach_id, c.client_id))
  ) into result;
  return result;
end
$$;
revoke execute on function public.person_data(uuid) from public, anon, authenticated;
