-- Admin phase 2, foods (spec T-042b). Content admins and owners, with the
-- second step, check foods people share, answer wrong-food reports, see
-- searches that found nothing, fix numbers on our foods, and see which own
-- exercises many people add. Every change goes in the admin log.

-- Words as search compares them: lower case, letters and digits only.
create function public.food_words(s text) returns text
language sql immutable set search_path = public as $$
  select trim(regexp_replace(lower(coalesce(s, '')), '[^a-z0-9]+', ' ', 'g'))
$$;

-- Content admins or owners, with the second step.
create function public.need_content() returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin('content') then
    raise exception 'not allowed';
  end if;
end
$$;

revoke execute on function public.need_content() from public, anon, authenticated;

-- 1. Foods people share ------------------------------------------------------

-- A checked food from a member. Its numbers were checked by an admin.
alter table public.foods drop constraint foods_source_check;
alter table public.foods add constraint foods_source_check
  check (source in ('usda', 'ifct', 'indb', 'trackMeFit', 'aiEstimate', 'community'));

-- private: only the person. waiting: asked to share. approved: a copy is in
-- foods for everyone. rejected: stays private, with the admin's note.
alter table public.custom_foods
  add column share text not null default 'private' check (share in ('private', 'waiting', 'approved', 'rejected')),
  add column shared_at timestamptz,
  add column reviewed_by uuid references auth.users (id) on delete set null,
  add column reviewed_at timestamptz,
  add column review_note text check (review_note is null or length(review_note) <= 300);

create index custom_foods_waiting on public.custom_foods (shared_at) where share = 'waiting';

-- People may only ask to share, or take the ask back. Only the review
-- function decides, and only it writes the review columns.
create function public.custom_food_share_rules() returns trigger
language plpgsql as $$
begin
  if current_user not in ('authenticated', 'anon') then
    return new;
  end if;
  if new.reviewed_by is distinct from old.reviewed_by or new.reviewed_at is distinct from old.reviewed_at
    or new.review_note is distinct from old.review_note then
    raise exception 'only an admin can review a food';
  end if;
  if new.share is distinct from old.share then
    if not (new.share = 'waiting' and old.share in ('private', 'rejected')) and not (new.share = 'private' and old.share = 'waiting') then
      raise exception 'only an admin can review a food';
    end if;
    new.shared_at := case when new.share = 'waiting' then now() end;
  end if;
  return new;
end
$$;

create trigger custom_foods_share_rules before update on public.custom_foods
  for each row execute function public.custom_food_share_rules();

create function public.custom_food_new_is_private() returns trigger
language plpgsql as $$
begin
  if current_user in ('authenticated', 'anon') then
    new.share := 'private';
    new.shared_at := null;
    new.reviewed_by := null;
    new.reviewed_at := null;
    new.review_note := null;
  end if;
  return new;
end
$$;

create trigger custom_foods_new_private before insert on public.custom_foods
  for each row execute function public.custom_food_new_is_private();

-- Foods waiting for a check, oldest first. No person is shown.
create function public.admin_food_queue(lim int default 50)
returns table (id uuid, name text, brand text, barcode text, state text, kcal numeric, protein_g numeric, carb_g numeric,
  fat_g numeric, portions jsonb, is_recipe boolean, shared_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.need_content();
  return query
    select f.id, f.name, f.brand, f.barcode, f.state, f.kcal, f.protein_g, f.carb_g, f.fat_g, f.portions, f.recipe is not null, f.shared_at
    from public.custom_foods f
    where f.share = 'waiting'
    order by f.shared_at, f.id
    limit least(greatest(lim, 1), 200);
end
$$;

-- Approve: a copy goes in foods for everyone, with the reviewer kept on the
-- person's row and in the log. Reject: it stays private, with the reason.
create function public.admin_review_food(food uuid, approve boolean, why text) returns void
language plpgsql security definer set search_path = public as $$
declare
  f public.custom_foods;
begin
  perform public.need_content();
  if why is null or length(trim(why)) = 0 then
    raise exception 'a reason is needed';
  end if;
  select * into f from public.custom_foods where id = food and share = 'waiting' for update;
  if not found then
    raise exception 'food not waiting';
  end if;
  if approve then
    insert into public.foods (id, name, brand, source, source_id, barcode, state, kcal, protein_g, carb_g, fat_g, portions,
      search_name, search_terms)
    values ('member:' || f.id, f.name, f.brand, 'community', f.id::text, f.barcode, f.state, f.kcal, f.protein_g, f.carb_g, f.fat_g,
      f.portions, public.food_words(f.name), concat_ws(' ', public.food_words(f.name), nullif(public.food_words(f.brand), '')));
  end if;
  update public.custom_foods
    set share = case when approve then 'approved' else 'rejected' end,
      reviewed_by = auth.uid(), reviewed_at = now(), review_note = left(trim(why), 300)
    where id = food;
  perform public.write_admin_log(case when approve then 'approve food' else 'reject food' end, food, why,
    jsonb_build_object('name', f.name));
end
$$;

-- 2. Wrong-food reports ------------------------------------------------------

create table public.food_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  food_id text not null check (length(food_id) between 1 and 200),
  food_name text not null check (length(food_name) between 1 and 200),
  problem text not null check (problem in ('numbers', 'name', 'portions', 'other')),
  note text check (note is null or length(note) <= 500),
  status text not null default 'open' check (status in ('open', 'fixed', 'dismissed')),
  created_at timestamptz not null default now(),
  closed_by uuid references auth.users (id) on delete set null,
  closed_at timestamptz
);
-- One open report per person per food.
create unique index food_reports_one_open on public.food_reports (user_id, food_id) where status = 'open';
create index food_reports_open on public.food_reports (created_at) where status = 'open';

alter table public.food_reports enable row level security;
revoke all on public.food_reports from anon, authenticated;
grant select, insert (food_id, food_name, problem, note) on public.food_reports to authenticated;
create policy "own reports" on public.food_reports for select to authenticated using (user_id = auth.uid());
create policy "report a food" on public.food_reports for insert to authenticated with check (user_id = auth.uid());

-- Open reports, oldest first, with how many people reported the same food.
create function public.admin_food_reports(lim int default 50)
returns table (id uuid, food_id text, food_name text, problem text, note text, created_at timestamptz, reporters int)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.need_content();
  return query
    select r.id, r.food_id, r.food_name, r.problem, r.note, r.created_at,
      (count(*) over (partition by r.food_id))::int
    from public.food_reports r
    where r.status = 'open'
    order by r.created_at, r.id
    limit least(greatest(lim, 1), 200);
end
$$;

create function public.admin_close_food_report(report uuid, fixed boolean, why text) returns void
language plpgsql security definer set search_path = public as $$
declare
  r public.food_reports;
begin
  perform public.need_content();
  update public.food_reports
    set status = case when fixed then 'fixed' else 'dismissed' end, closed_by = auth.uid(), closed_at = now()
    where id = report and status = 'open'
    returning * into r;
  if not found then
    raise exception 'report not open';
  end if;
  perform public.write_admin_log(case when fixed then 'fix food report' else 'dismiss food report' end, report, why,
    jsonb_build_object('food_id', r.food_id));
end
$$;

-- 3. Searches that found nothing -------------------------------------------

-- Search words only, never who searched.
create table public.food_search_misses (
  q text primary key check (q ~ '^[a-z0-9 ]{3,60}$'),
  times int not null default 1,
  first_at timestamptz not null default now(),
  last_at timestamptz not null default now()
);
create index food_search_misses_last on public.food_search_misses (last_at);

alter table public.food_search_misses enable row level security;
revoke all on public.food_search_misses from anon, authenticated;

create function public.note_food_miss(q text) returns void
language plpgsql security definer set search_path = public as $$
declare
  words text := public.food_words(q);
begin
  if auth.uid() is null or length(words) not between 3 and 60 then
    return;
  end if;
  insert into public.food_search_misses (q) values (words)
  on conflict on constraint food_search_misses_pkey do update
    set times = food_search_misses.times + 1, last_at = now();
end
$$;

create function public.admin_food_misses(days int default 30, lim int default 50)
returns table (q text, times int, last_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.need_content();
  return query
    select m.q, m.times, m.last_at
    from public.food_search_misses m
    where m.last_at >= now() - make_interval(days => least(greatest(days, 1), 365))
    order by m.times desc, m.last_at desc
    limit least(greatest(lim, 1), 200);
end
$$;

-- 4. Fixing a food -----------------------------------------------------------

-- Name and numbers per 100 g of one of our foods. Open Food Facts packs
-- stay as Open Food Facts has them.
create function public.admin_edit_food(food text, new_name text, new_kcal numeric, new_protein numeric, new_carb numeric,
  new_fat numeric, why text) returns void
language plpgsql security definer set search_path = public as $$
declare
  f public.foods;
begin
  perform public.need_content();
  if why is null or length(trim(why)) = 0 then
    raise exception 'a reason is needed';
  end if;
  if length(trim(coalesce(new_name, ''))) not between 1 and 120 or new_kcal not between 0 and 950
    or new_protein not between 0 and 100 or new_carb not between 0 and 100 or new_fat not between 0 and 100 then
    raise exception 'food values not valid';
  end if;
  select * into f from public.foods where id = food for update;
  if not found then
    raise exception 'no such food';
  end if;
  update public.foods
    set name = trim(new_name), kcal = new_kcal, protein_g = new_protein, carb_g = new_carb, fat_g = new_fat,
      search_name = public.food_words(new_name),
      search_terms = concat_ws(' ', public.food_words(new_name), nullif(array_to_string(search_aliases, ' '), ''), nullif(public.food_words(brand), ''))
    where id = food;
  perform public.write_admin_log('edit food', null, why, jsonb_build_object('food_id', food,
    'before', jsonb_build_object('name', f.name, 'kcal', f.kcal, 'protein_g', f.protein_g, 'carb_g', f.carb_g, 'fat_g', f.fat_g),
    'after', jsonb_build_object('name', trim(new_name), 'kcal', new_kcal, 'protein_g', new_protein, 'carb_g', new_carb, 'fat_g', new_fat)));
end
$$;

-- 5. Own exercises many people add -----------------------------------------

-- Names added by 3 or more people, so one person's own label never shows.
create function public.admin_popular_exercises(lim int default 30)
returns table (name text, people int)
language plpgsql stable security definer set search_path = public as $$
begin
  perform public.need_content();
  return query
    select lower(trim(e.name)), count(distinct e.owner_id)::int
    from public.custom_exercises e
    group by lower(trim(e.name))
    having count(distinct e.owner_id) >= 3
    order by count(distinct e.owner_id) desc, lower(trim(e.name))
    limit least(greatest(lim, 1), 100);
end
$$;

revoke execute on function public.admin_food_queue(int), public.admin_review_food(uuid, boolean, text),
  public.admin_food_reports(int), public.admin_close_food_report(uuid, boolean, text),
  public.note_food_miss(text), public.admin_food_misses(int, int),
  public.admin_edit_food(text, text, numeric, numeric, numeric, numeric, text),
  public.admin_popular_exercises(int) from public, anon;
grant execute on function public.admin_food_queue(int), public.admin_review_food(uuid, boolean, text),
  public.admin_food_reports(int), public.admin_close_food_report(uuid, boolean, text),
  public.note_food_miss(text), public.admin_food_misses(int, int),
  public.admin_edit_food(text, text, numeric, numeric, numeric, numeric, text),
  public.admin_popular_exercises(int) to authenticated;

-- "Download my data" now holds food reports. The reviewer's id stays out.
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
    'set_rule_events', (select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at), '[]') from set_rule_events x where x.user_id = me)
  ) into result;
  return result;
end
$$;
