// The USDA bulk list (spec T-015): every generic food in USDA SR Legacy and
// Foundation, for the database search only. Our Indian dishes and named
// foods still come first (search_foods ranks these rows lower). Fast food,
// restaurant meals, baby foods and US brand products are left out, since
// they don't help people in India. Pure: the caller passes in the tables.

import { normalize } from './search'
import { tagsFromText } from './dietTags'
import { parseUsdaMacros, splitCsvLine, type UsdaRow } from './indian/resolve'
import { stateOf } from './catalogue'
import type { Food } from './types'

/** USDA groups left out of the bulk list. */
export const SKIP_CATEGORIES = new Set([
  'Fast Foods',
  'Restaurant Foods',
  'Baby Foods',
  'American Indian/Alaska Native Foods',
  'Meals, Entrees, and Side Dishes',
])

/** Brand products: a word in capitals (KELLOGG'S) or a known brand first. */
const ALL_CAPS = /\b[A-Z]{2,}['A-Z]*\b/
const BRAND = /^(Pillsbury|Kraft|Campbell|Oscar Mayer|Hormel|Kellogg|General Mills|Quaker|Nabisco|Keebler|Hershey|Nestle|Archway|Mission|Martha White|Kashi|Heinz|Tyson|Lean Cuisine|Stouffer|Banquet|Hot Pockets|Kentucky Fried|Pizza Hut|Domino|Pepperidge Farm|George Weston|Interstate Brands|Mary's Gone|Sage Valley|Reddi Wip|Continental Mills|Mckee Baking)|single brand|brand loaf|brand, /i

function categories(csv: string): Map<string, string> {
  const lines = csv.split(/\r?\n/).filter((l) => l.trim())
  const header = splitCsvLine(lines[0])
  const id = header.indexOf('fdc_id')
  const cat = header.indexOf('category')
  return new Map(lines.slice(1).map((l) => {
    const v = splitCsvLine(l)
    return [v[id], v[cat]] as const
  }))
}

const keep = (row: UsdaRow, category: string | undefined) =>
  !SKIP_CATEGORIES.has(category ?? '') && !ALL_CAPS.test(row.description) && !BRAND.test(row.description) && Number.isFinite(row.per100g.kcal)

function toFood(row: UsdaRow): Food {
  const name = row.description
  return {
    id: `usda:${row.fdcId}`,
    name,
    aliases: [],
    source: 'usda',
    sourceId: row.fdcId,
    state: stateOf(name),
    per100g: row.per100g,
    portions: [],
    tags: [...tagsFromText(name)].sort(),
    tagsGuessed: true,
  }
}

/** The bulk foods: Foundation wins over SR Legacy for the same name. Foods
 * already in our own list (`skipIds`) are left out. Sorted by id. */
export function usdaBulk(srCsv: string, foundationCsv: string, skipIds: Set<string>): Food[] {
  const byName = new Map<string, Food>()
  for (const csv of [srCsv, foundationCsv]) {
    const cats = categories(csv)
    for (const row of parseUsdaMacros(csv)) {
      if (!keep(row, cats.get(row.fdcId))) continue
      const f = toFood(row)
      if (skipIds.has(f.id)) continue
      byName.set(normalize(f.name), f)
    }
  }
  return [...byName.values()].sort((a, b) => a.id.localeCompare(b.id))
}
