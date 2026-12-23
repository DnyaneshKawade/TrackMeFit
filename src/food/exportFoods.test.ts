import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { buildCatalogue } from './catalogue'
import { fromRow, splitBySource, toCsv, toRow } from './foodRows'
import { standInWords, usesStandIn } from './types'
import { RECIPES } from './indian/recipes'

// The CSVs DK imports into Supabase (T-038) must match the bundled list.
// If this fails, run `npm run export-foods` and commit the files.
// Stand-in words added in T-031d, in their own migration.
const LATER = new Set(['methi leaves', 'Malabar spinach', 'gongura', 'parwal', 'tindora', 'snake gourd', 'kantola', 'tinda', 'gavar', 'raw mango', 'raw papaya', 'amla', 'makhana', 'black rice', 'malt drink'])
const later = (f: Parameters<typeof standInWords>[0]) => standInWords(f).some((w) => LATER.has(w))
// T-031e: syrups and dried prawns use stand-ins; papad is now a USDA food.
const LATEST = new Set(['rose syrup', 'nannari syrup', 'hazelnut syrup', 'blue curacao syrup', 'dried prawns'])
const papadDishes = new Set(RECIPES.filter((r) => r.ingredients.some((i) => i.foodId === 'tmf:ing:westeast-papad')).map((r) => r.id))
const latest = (f: Parameters<typeof standInWords>[0]) => standInWords(f).some((w) => LATEST.has(w)) || papadDishes.has(f.id)
const migrationRows = (file: string) => {
  const sql = readFileSync(`supabase/migrations/${file}`, 'utf8')
  return JSON.parse(sql.slice(sql.indexOf("'[") + 1, sql.indexOf("]'::jsonb") + 1).replace(/''/g, "'"))
}

describe('food export (T-038)', () => {
  const parts = splitBySource(buildCatalogue(readFileSync('data/usda/sr_legacy_macros.csv', 'utf8'), readFileSync('data/off/india_products.csv', 'utf8')))

  it('foods.csv matches the bundled list, with no Open Food Facts rows', () => {
    expect(readFileSync('data/export/foods.csv', 'utf8')).toBe(toCsv(parts.foods))
    expect(parts.foods.some((f) => f.source === 'openFoodFacts')).toBe(false)
  })

  it('the stand-in dishes migration holds the same stand-in rows as the bundled list (T-031a, T-031b)', () => {
    // Khoya and the T-031d foods came later, in their own files below.
    const before = parts.foods.filter((f) => usesStandIn(f) && !standInWords(f).includes('khoya') && !later(f) && !latest(f))
    expect(migrationRows('20261223000000_stand_in_dishes.sql')).toEqual(before.map(toRow))
    expect(before.length).toBeGreaterThan(500)
  })

  it('the khoya dishes migration holds the same khoya rows as the bundled list (T-031c)', () => {
    expect(migrationRows('20261224000000_khoya_dishes.sql')).toEqual(parts.foods.filter((f) => standInWords(f).includes('khoya') && !later(f) && !latest(f)).map(toRow))
  })

  it('the greens and gourds migration holds the same rows as the bundled list (T-031d)', () => {
    const rows = parts.foods.filter((f) => later(f) && !latest(f))
    expect(migrationRows('20261226000000_greens_gourds_dishes.sql')).toEqual(rows.map(toRow))
    expect(rows.length).toBeGreaterThan(80)
  })

  it('the syrups and papad migration holds the same rows as the bundled list (T-031e)', () => {
    const rows = parts.foods.filter(latest)
    expect(migrationRows('20261227000000_syrup_papad_dishes.sql')).toEqual(rows.map(toRow))
    expect(rows.length).toBe(19)
  })

  it('off_products.csv holds only Open Food Facts rows', () => {
    expect(readFileSync('data/export/off_products.csv', 'utf8')).toBe(toCsv(parts.off))
    expect(parts.off.every((f) => f.source === 'openFoodFacts')).toBe(true)
  })
})

describe('foods without portions (fix)', () => {
  const plain = { id: 'usda:1', name: 'Arrowroot flour', state: 'raw', per100g: { kcal: 357, proteinG: 0.3, carbG: 88, fatG: 0.1 }, portions: [], source: 'usda' } as const

  it('writes no portions as a JSON [] so the database stores an array', () => {
    const line = toCsv([{ ...plain, portions: [] }]).split('\n')[1]
    expect(line).toContain(',raw,357,0.3,88,0.1,[],{},')
  })

  it('reads a row stored with {} portions as having none, instead of crashing the amount screen', () => {
    const row = { ...toRow({ ...plain, portions: [] }), portions: {} as never }
    expect(fromRow(row).portions).toEqual([])
  })
})
