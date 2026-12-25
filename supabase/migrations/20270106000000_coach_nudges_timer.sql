-- Switch on the morning timer for automatic coach messages (T-287), so the
-- owner does not need to do it by hand. Needs no secret: the job is plain SQL.
-- Where pg_cron can't be switched on (such as the test database), nothing happens.
do $$
begin
  begin
    create extension if not exists pg_cron;
  exception when others then
    raise notice 'pg_cron not available: %', sqlerrm;
  end;
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    -- cron.schedule with a job name replaces any job of that name.
    execute $q$select cron.schedule('coach-nudges', '30 4 * * *', 'select public.run_coach_nudges((now() at time zone ''Asia/Kolkata'')::date)')$q$;
  end if;
end
$$;
