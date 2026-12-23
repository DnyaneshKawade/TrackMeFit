-- Search order (T-241). Within each match level, a food with household
-- amounts (1 roti, 1 katori) comes first, since it is easier to log. A word at
-- the start of, or inside, the name now beats the same word in an alias, so
-- "roti" ranks "Roti with ghee" above "2 roti + dal". Mirrors src/food/search.ts.
-- Also fixes a few aliases: plain roti answers "roti", boiled egg answers
-- "egg", and chicken skin no longer answers "chicken". Rows are the same as
-- data/export/foods.csv, updated only when the foods table is loaded.
-- Load pg_trgm in this session first. Until it loads, Postgres does not know
-- the threshold setting below, and only a superuser may set an unknown one.
select extensions.similarity('a', 'a');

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
  order by s.score desc, jsonb_array_length((s.f).portions) = 0, case when s.score = 20 then word_similarity(s.q, (s.f).search_terms) end desc nulls last, (s.f).source_rank, length((s.f).search_name), (s.f).id
  limit least(greatest(coalesce(lim, 30), 1), 50)
$$;

update public.foods f set
  aliases = r.aliases,
  search_name = r.search_name,
  search_aliases = r.search_aliases,
  search_terms = r.search_terms
from jsonb_populate_recordset(null::public.foods, '[{"id":"tmf:dish:roti","name":"Roti / phulka (no ghee)","aliases":["roti","plain roti","chapati","phulka","fulka"],"brand":null,"source":"trackMeFit","source_id":"tmf:dish:roti","barcode":null,"state":"cooked","kcal":255,"protein_g":9.9,"carb_g":54,"fat_g":1.9,"portions":[{"label":"1 roti","grams":40}],"tags":[],"tags_guessed":false,"search_name":"roti phulka no ghee","search_aliases":["roti","plain roti","chapati","phulka","fulka"],"search_terms":"roti phulka no ghee roti plain roti chapati phulka fulka"},{"id":"tmf:dish:boiled-egg","name":"Boiled egg","aliases":["egg","eggs","anda","ubla anda","hard boiled egg","egg boiled"],"brand":null,"source":"trackMeFit","source_id":"tmf:dish:boiled-egg","barcode":null,"state":"cooked","kcal":143,"protein_g":12.6,"carb_g":0.7,"fat_g":9.5,"portions":[{"label":"1 egg (50 g)","grams":50}],"tags":["egg"],"tags_guessed":false,"search_name":"boiled egg","search_aliases":["egg","eggs","anda","ubla anda","hard boiled egg","egg boiled"],"search_terms":"boiled egg egg eggs anda ubla anda hard boiled egg egg boiled"},{"id":"usda:171453","name":"Chicken skin, batter-fried","aliases":["chicken skin","murgi skin"],"brand":null,"source":"usda","source_id":"171453","barcode":null,"state":"cooked","kcal":394,"protein_g":10.32,"carb_g":23.15,"fat_g":28.83,"portions":[],"tags":["meat"],"tags_guessed":true,"search_name":"chicken skin batter fried","search_aliases":["chicken skin","murgi skin"],"search_terms":"chicken skin batter fried chicken skin murgi skin"},{"id":"usda:171454","name":"Chicken skin, flour-coated, fried","aliases":["chicken skin","murgi skin"],"brand":null,"source":"usda","source_id":"171454","barcode":null,"state":"cooked","kcal":502,"protein_g":19.09,"carb_g":9.34,"fat_g":42.58,"portions":[],"tags":["meat"],"tags_guessed":true,"search_name":"chicken skin flour coated fried","search_aliases":["chicken skin","murgi skin"],"search_terms":"chicken skin flour coated fried chicken skin murgi skin"},{"id":"usda:171452","name":"Chicken skin, raw","aliases":["chicken skin","murgi skin"],"brand":null,"source":"usda","source_id":"171452","barcode":null,"state":"raw","kcal":349,"protein_g":13.33,"carb_g":0,"fat_g":32.35,"portions":[],"tags":["meat"],"tags_guessed":true,"search_name":"chicken skin raw","search_aliases":["chicken skin","murgi skin"],"search_terms":"chicken skin raw chicken skin murgi skin"},{"id":"usda:171055","name":"Chicken skin, roasted","aliases":["chicken skin","murgi skin"],"brand":null,"source":"usda","source_id":"171055","barcode":null,"state":"cooked","kcal":454,"protein_g":20.36,"carb_g":0,"fat_g":40.68,"portions":[],"tags":["meat"],"tags_guessed":true,"search_name":"chicken skin roasted","search_aliases":["chicken skin","murgi skin"],"search_terms":"chicken skin roasted chicken skin murgi skin"},{"id":"usda:171056","name":"Chicken skin, stewed","aliases":["chicken skin","murgi skin"],"brand":null,"source":"usda","source_id":"171056","barcode":null,"state":"cooked","kcal":363,"protein_g":15.22,"carb_g":0,"fat_g":33.04,"portions":[],"tags":["meat"],"tags_guessed":true,"search_name":"chicken skin stewed","search_aliases":["chicken skin","murgi skin"],"search_terms":"chicken skin stewed chicken skin murgi skin"}]'::jsonb) r
where f.id = r.id;
