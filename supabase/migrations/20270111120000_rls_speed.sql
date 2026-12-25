-- Speed (T-299): Supabase's own advice for row rules. Written as
-- auth.uid(), the check runs once for every row the query reads. Written as
-- (select auth.uid()), Postgres works it out once per query, which is much
-- faster on big tables. The rules themselves stay exactly the same.
-- This rewrites every rule in the public schema, so later rules follow it
-- too if they are written the same way.
do $$
declare
  r record;
  using_sql text;
  check_sql text;
  stmt text;
begin
  for r in
    select tablename, policyname, qual, with_check
    from pg_policies
    where schemaname = 'public'
      and (qual ~ '(?<!SELECT )auth\.(uid|jwt)\(\)' or with_check ~ '(?<!SELECT )auth\.(uid|jwt)\(\)')
  loop
    using_sql := regexp_replace(r.qual, '(?<!SELECT )auth\.(uid|jwt)\(\)', '(select auth.\1())', 'g');
    check_sql := regexp_replace(r.with_check, '(?<!SELECT )auth\.(uid|jwt)\(\)', '(select auth.\1())', 'g');
    stmt := format('alter policy %I on public.%I', r.policyname, r.tablename);
    if using_sql is not null then
      stmt := stmt || format(' using (%s)', using_sql);
    end if;
    if check_sql is not null then
      stmt := stmt || format(' with check (%s)', check_sql);
    end if;
    execute stmt;
  end loop;
end
$$;
