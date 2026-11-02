import { beforeAll, describe, expect, it } from 'vitest'
import { createTestDb, type TestDb } from './testDb'

// Water (spec T-144): one row a day, for the person only.

let t: TestDb
let asha: string
let ravi: string

beforeAll(async () => {
  t = await createTestDb()
  asha = await t.signUp('asha@example.com')
  ravi = await t.signUp('ravi@example.com')
}, 30_000)

describe('water (T-144)', () => {
  it('4. people save one row a day for themselves, within limits, and it is in their data download', async () => {
    await t.as(asha, async (db) => {
      await db.query(`insert into water_logs (logged_on, glasses, goal) values ('2026-10-24', 5, 10)`)
      await db.query(`insert into water_logs (logged_on, glasses) values ('2026-10-25', 2)
        on conflict (user_id, logged_on) do update set glasses = excluded.glasses`)
      await db.query(`insert into water_logs (logged_on, glasses) values ('2026-10-25', 3)
        on conflict (user_id, logged_on) do update set glasses = excluded.glasses`)
    })
    await expect(t.as(asha, (db) => db.query(`insert into water_logs (logged_on, glasses) values ('2026-10-26', 31)`))).rejects.toThrow()
    await expect(t.as(asha, (db) => db.query(`insert into water_logs (logged_on, glasses, goal) values ('2026-10-26', 1, 2)`))).rejects.toThrow()
    await expect(t.as(ravi, (db) => db.query(`insert into water_logs (user_id, logged_on, glasses) values ($1, '2026-10-26', 1)`, [asha]))).rejects.toThrow()
    expect((await t.as(ravi, (db) => db.query('select * from water_logs'))).rows).toEqual([])
    const mine = await t.as(asha, (db) => db.query<{ glasses: number; goal: number }>('select glasses, goal from water_logs order by logged_on'))
    expect(mine.rows).toEqual([{ glasses: 5, goal: 10 }, { glasses: 3, goal: 8 }])
    const data = await t.db.query<{ export_my_data: { water_logs: unknown[] } }>('select person_data($1) as export_my_data', [asha])
    expect(data.rows[0].export_my_data.water_logs).toHaveLength(2)
  })
})
