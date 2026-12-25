// Row rules read the signed-in person once per query (spec T-299).
import { describe, expect, it } from 'vitest'
import { createTestDb } from './testDb'

describe('fast row rules (T-299)', () => {
  it('1. no rule in the public schema calls auth.uid() or auth.jwt() once per row', async () => {
    const { db } = await createTestDb()
    const all = await db.query<{ n: number }>(`select count(*)::int as n from pg_policies where schemaname = 'public'`)
    expect(all.rows[0].n).toBeGreaterThan(50)
    const slow = await db.query<{ tablename: string; policyname: string }>(
      `select tablename, policyname from pg_policies where schemaname = 'public'
         and (qual ~ '(?<!SELECT )auth\\.(uid|jwt)\\(\\)' or with_check ~ '(?<!SELECT )auth\\.(uid|jwt)\\(\\)')`,
    )
    expect(slow.rows).toEqual([])
  }, 60_000)

  it('2. the rules still let a person read only their own food log', async () => {
    const t = await createTestDb()
    const asha = await t.signUp('asha@example.com')
    const ravi = await t.signUp('ravi@example.com')
    await t.as(asha, (db) => db.query(`insert into public.food_logs (user_id, meal, food_id, food_name, grams, kcal, protein_g, carb_g, fat_g) values ($1, 'breakfast', 'tmf:dish:poha', 'Poha', 150, 250, 5, 40, 7)`, [asha]))
    const own = await t.as(asha, (db) => db.query('select food_name from public.food_logs'))
    const other = await t.as(ravi, (db) => db.query('select food_name from public.food_logs'))
    expect(own.rows).toEqual([{ food_name: 'Poha' }])
    expect(other.rows).toEqual([])
  }, 60_000)
})
