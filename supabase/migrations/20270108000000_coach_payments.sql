-- Coach payments by UPI (spec T-142). Money goes from the client's UPI app
-- straight to the coach's UPI ID; Track Me Fit never holds it. The app only
-- keeps a record: the client says "I paid", the coach says "Got it".

create table public.coach_pay_settings (
  coach_id uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  upi_id text not null check (upi_id ~ '^[A-Za-z0-9._-]{2,100}@[A-Za-z]{2,64}$'),
  monthly_fee int not null check (monthly_fee between 1 and 100000),
  updated_at timestamptz not null default now()
);

create table public.coach_payments (
  id uuid primary key default gen_random_uuid(),
  link_id uuid not null references public.coach_clients (id) on delete cascade,
  amount int not null check (amount between 1 and 100000),
  paid_on date not null default current_date,
  -- claimed: the client says they paid. confirmed: the coach got it.
  status text not null default 'claimed' check (status in ('claimed', 'confirmed')),
  created_by uuid not null default auth.uid(),
  created_at timestamptz not null default now()
);
create index coach_payments_link on public.coach_payments (link_id, paid_on desc);

-- True when the signed-in person is the client of this active link.
create function public.is_link_client(link uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.coach_clients where id = link and status = 'active' and client_id = auth.uid())
$$;
revoke execute on function public.is_link_client(uuid) from public, anon;
grant execute on function public.is_link_client(uuid) to authenticated;

alter table public.coach_pay_settings enable row level security;
alter table public.coach_payments enable row level security;
-- The coach keeps their own settings; their active clients can read them to pay.
create policy "own settings" on public.coach_pay_settings for all to authenticated
  using (coach_id = auth.uid()) with check (coach_id = auth.uid());
create policy "clients read" on public.coach_pay_settings for select to authenticated
  using (exists (select 1 from public.coach_clients c where c.coach_id = coach_pay_settings.coach_id and c.client_id = auth.uid() and c.status = 'active'));
create policy "read in link" on public.coach_payments for select to authenticated using (public.in_link(link_id));
-- The client records a payment as claimed; the coach can record one as confirmed (like cash).
create policy "client claims" on public.coach_payments for insert to authenticated
  with check (created_by = auth.uid() and public.is_link_client(link_id) and status = 'claimed');
create policy "coach records" on public.coach_payments for insert to authenticated
  with check (created_by = auth.uid() and public.is_link_coach(link_id) and status = 'confirmed');
create policy "coach confirms" on public.coach_payments for update to authenticated
  using (public.is_link_coach(link_id)) with check (public.is_link_coach(link_id) and status = 'confirmed');
create policy "remove own claim" on public.coach_payments for delete to authenticated
  using (created_by = auth.uid() and status = 'claimed');

revoke all on public.coach_pay_settings, public.coach_payments from public, anon, authenticated;
grant select, delete on public.coach_pay_settings to authenticated;
grant insert (upi_id, monthly_fee, updated_at), update (upi_id, monthly_fee, updated_at) on public.coach_pay_settings to authenticated;
grant select, delete on public.coach_payments to authenticated;
grant insert (link_id, amount, paid_on, status) on public.coach_payments to authenticated;
grant update (status) on public.coach_payments to authenticated;

-- The person's data export includes payment settings and records.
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
      join coach_clients c on c.id = x.link_id where me in (c.coach_id, c.client_id))
  ) into result;
  return result;
end
$$;
revoke execute on function public.person_data(uuid) from public, anon, authenticated;
