import { describe, expect, it } from 'vitest'
import { createTestDb } from './testDb'

describe('weekly check for everyone (T-230)', () => {
  it('1. a person without a coach saves and changes a check with the hunger answer; others read nothing', async () => {
    const t = await createTestDb()
    const asha = await t.signUp('asha@example.com')
    const ravi = await t.signUp('ravi@example.com')
    const id = await t
      .as(asha, (db) => db.query<{ id: string }>(`insert into check_ins (week_start, energy, sleep, mood, diet, training, hunger) values ('2026-12-21', 4, 2, 4, 3, 4, 2) returning id`))
      .then((r) => r.rows[0].id)
    await t.as(asha, (db) => db.query(`update check_ins set hunger = 3 where id = $1`, [id]))
    expect(await t.as(asha, (db) => db.query<{ hunger: number }>('select hunger from check_ins').then((r) => r.rows[0].hunger))).toBe(3)
    // Only 1 to 5; older rows may have none.
    await expect(t.as(asha, (db) => db.query(`update check_ins set hunger = 6 where id = $1`, [id]))).rejects.toThrow(/check/)
    await t.as(asha, (db) => db.query(`insert into check_ins (week_start, energy, sleep, mood, diet, training) values ('2026-12-14', 3, 3, 3, 3, 3)`))
    expect(await t.as(ravi, (db) => db.query('select * from check_ins').then((r) => r.rows.length))).toBe(0)
  })
})
