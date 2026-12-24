// Writes the USDA bulk migration (spec T-015): the usda_foods table, the
// search view and search order, and every bulk food as one insert.
// Run: npx tsx scripts/usda/bulk-sql.ts
import { readFileSync, writeFileSync } from 'node:fs'
import { buildCatalogue } from '../../src/food/catalogue'
import { toRow } from '../../src/food/foodRows'
import { usdaBulk } from '../../src/food/usdaBulk'

const sr = readFileSync('data/usda/sr_legacy_macros.csv', 'utf8')
const foundation = readFileSync('data/usda/foundation_macros.csv', 'utf8')
const ours = new Set(buildCatalogue(sr, readFileSync('data/off/india_products.csv', 'utf8')).map((f) => f.id))
const foods = usdaBulk(sr, foundation, ours)
const head = readFileSync('scripts/usda/bulk-head.sql', 'utf8')
const json = JSON.stringify(foods.map(toRow)).replace(/'/g, "''")
const out = `${head}
insert into public.usda_foods
select * from jsonb_populate_recordset(null::public.usda_foods, '${json}'::jsonb)
on conflict (id) do nothing;
`
writeFileSync('supabase/migrations/20270104000000_usda_bulk.sql', out)
console.log(`usda bulk foods: ${foods.length}, ${Math.round(out.length / 1024)} KB`)
