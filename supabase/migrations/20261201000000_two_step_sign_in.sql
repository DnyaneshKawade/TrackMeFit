-- Optional two-step sign-in (spec T-102). Once a person turns it on, a
-- sign-in without the code can't read or change any of their data: every
-- table with row-level security gets a restrictive policy that needs the
-- code ("aal2") whenever the person has a verified code app. People without
-- one are not affected. Tables added later need the same policy.

create function public.second_step_ok() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2'
    or not exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status = 'verified')
$$;
revoke all on function public.second_step_ok() from public;
grant execute on function public.second_step_ok() to authenticated;

do $$
declare t record;
begin
  for t in
    select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity
  loop
    execute format(
      'create policy "two-step sign-in" on public.%I as restrictive to authenticated using ((select public.second_step_ok())) with check ((select public.second_step_ok()))',
      t.relname
    );
  end loop;
end $$;

create policy "two-step sign-in" on storage.objects as restrictive to authenticated
  using ((select public.second_step_ok())) with check ((select public.second_step_ok()));
