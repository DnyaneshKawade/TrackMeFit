import { beforeAll, describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { createTestDb, type TestDb } from './testDb'
import { buildCatalogue } from '../food/catalogue'
import { splitBySource, toRow, type FoodRow } from '../food/foodRows'

// Spec T-015: the USDA bulk list in the database search.

let t: TestDb
const search = (q: string, lim = 10) => t.as(null, async (db) => (await db.query<FoodRow & { source_rank: number }>('select f.*, s.source_rank from search_foods($1, $2) f join food_search s using (id)', [q, lim])).rows)

beforeAll(async () => {
  t = await createTestDb()
  const { foods, off } = splitBySource(buildCatalogue(readFileSync('data/usda/sr_legacy_macros.csv', 'utf8'), readFileSync('data/off/india_products.csv', 'utf8')))
  for (const [table, rows] of [['foods', foods], ['off_products', off]] as const)
    await t.db.query(`insert into ${table} select * from jsonb_populate_recordset(null::${table}, $1::jsonb)`, [JSON.stringify(rows.map(toRow))])
}, 60_000)

describe('USDA bulk list in search (T-015)', () => {
  it('3. the migration adds thousands of USDA foods that anyone can read but nobody can change', async () => {
    const n = (await t.as(null, (db) => db.query<{ n: number }>('select count(*)::int as n from usda_foods'))).rows[0].n
    expect(n).toBeGreaterThan(4000)
    await expect(t.as(null, (db) => db.query(`delete from usda_foods`))).rejects.toThrow(/permission denied/)
    // None repeats a food in our own list.
    expect((await t.db.query<{ n: number }>('select count(*)::int as n from usda_foods u join foods f using (id)')).rows[0].n).toBe(0)
  })

  it('4. new foods are found, and our Indian dishes and named foods still come first', async () => {
    expect((await search('kale')).some((r) => r.source_rank === 4)).toBe(true)
    for (const q of ['dal', 'rice', 'spinach', 'chicken', 'milk', 'paneer', 'egg', 'banana', 'potato']) {
      const rows = await search(q)
      expect(rows[0].source_rank, q).toBeLessThan(4)
    }
  })
})
