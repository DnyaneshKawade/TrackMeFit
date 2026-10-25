-- Two setup questions (spec T-147): when the person will log food, and what
-- they will do after a missed day. Both are optional. Reminders (T-100)
-- will use the first one.

alter table public.profiles
  add column log_time text check (log_time in ('after_meals', 'night', 'morning')),
  add column slip_plan text check (slip_plan in ('next_meal', 'next_day', 'from_memory'));
