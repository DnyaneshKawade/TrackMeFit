-- The weekly coach (T-230): everyone can send the weekly check, and it asks
-- one more question, "Feeling full" (1 means hungry a lot). Older rows have
-- no answer, so the column allows null. The table's RLS already lets each
-- person add and change their own rows, with or without a coach.

alter table public.check_ins
  add column hunger smallint check (hunger between 1 and 5);

grant insert (hunger) on public.check_ins to authenticated;
grant update (hunger) on public.check_ins to authenticated;
