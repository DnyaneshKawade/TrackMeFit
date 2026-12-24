-- USDA bulk list (T-015). Every generic food in USDA SR Legacy and
-- Foundation goes in its own table, made by scripts/usda/bulk-sql.ts from
-- data/usda. Fast food, restaurant meals, baby foods and US brands are left
-- out. Public domain (CC0).
-- Search: these rows rank 30 points lower, so our Indian dishes and named
-- foods still come first. An exact USDA name still beats a weak match.
-- Only the database search has them; the app's bundled list is unchanged.
select extensions.similarity('a', 'a');

create table if not exists public.usda_foods (like public.foods including defaults);
alter table public.usda_foods add primary key (id);
alter table public.usda_foods add check (source = 'usda');
create index if not exists usda_foods_search_terms on public.usda_foods using gin (search_terms extensions.gin_trgm_ops);
alter table public.usda_foods enable row level security;
create policy "anyone reads" on public.usda_foods for select to anon, authenticated using (true);
revoke all on public.usda_foods from anon, authenticated;
grant select on public.usda_foods to anon, authenticated;

create or replace view public.food_search with (security_invoker = true) as
  select f.*, case f.source when 'trackMeFit' then 1 else 2 end as source_rank from public.foods f
  union all
  select o.*, 3 as source_rank from public.off_products o
  union all
  select u.*, 4 as source_rank from public.usda_foods u;
grant select on public.food_search to anon, authenticated;

create or replace function public.search_foods(q text, lim int default 30)
returns setof public.food_search
language sql stable
set search_path = public, extensions
set pg_trgm.word_similarity_threshold = 0.4
as $$
  with query as (
    select trim(regexp_replace(lower(coalesce(q, '')), '[^a-z0-9]+', ' ', 'g')) as q
  ), parts as (
    select q, string_to_array(q, ' ') as tokens from query where length(q) >= 2
  ), scored as (
    select f, p.q, case
      when f.search_name = p.q or p.q = any(f.search_aliases) then 100
      when f.search_name like p.q || ' %' then 82
      when exists (select 1 from unnest(f.search_aliases) a where a like p.q || ' %') then 78
      when ' ' || f.search_name || ' ' like '% ' || p.q || ' %' then 67
      when exists (select 1 from unnest(f.search_aliases) a where ' ' || a || ' ' like '% ' || p.q || ' %') then 63
      when (select bool_and(' ' || f.search_terms || ' ' like '% ' || t || ' %') from unnest(p.tokens) t) then 60
      when f.search_name like p.q || '%'
        or exists (select 1 from unnest(f.search_aliases) a where a like p.q || '%') then 50
      when (select bool_and(' ' || f.search_terms like '% ' || t || '%') from unnest(p.tokens) t) then 40
      when p.q <% f.search_terms then 20
      else 0
    end as score
    from public.food_search f, parts p
    where f.search_terms like '%' || p.tokens[1] || '%' or p.q <% f.search_terms
  )
  select (s.f).* from scored s
  where s.score > 0
  order by s.score - case when (s.f).source_rank = 4 then 30 else 0 end desc, jsonb_array_length((s.f).portions) = 0, case when s.score = 20 then word_similarity(s.q, (s.f).search_terms) end desc nulls last, (s.f).source_rank, length((s.f).search_name), (s.f).id
  limit least(greatest(coalesce(lim, 30), 1), 50)
$$;
