import { beforeAll, describe, expect, it } from 'vitest'
import { createTestDb, type TestDb } from './testDb'

// More on training days (spec T-047): targets keep the weekdays picked.

describe('database (T-047)', () => {
  let t: TestDb
  let me: string
  beforeAll(async () => {
    t = await createTestDb()
    me = await t.signUp('asha@example.com')
  }, 30_000)

  it('9. keeps 1 to 6 weekdays from 0 to 6, or none', async () => {
    await t.as(me, async (db) => {
      const add = (days: number[] | null) =>
        db.query(`insert into diet_targets (user_id, kcal, protein_g, carb_g, fat_g, training_days) values ($1, 2000, 120, 220, 60, $2)`, [me, days])
      await add(null)
      await add([0, 2, 4])
      const r = await db.query<{ training_days: number[] | null }>('select training_days from diet_targets order by created_at')
      expect(r.rows.map((x) => x.training_days)).toEqual([null, [0, 2, 4]])
      await expect(add([7])).rejects.toThrow(/check/)
      await expect(add([])).rejects.toThrow(/check/)
      await expect(add([0, 1, 2, 3, 4, 5, 6])).rejects.toThrow(/check/)
    })
  })
})
