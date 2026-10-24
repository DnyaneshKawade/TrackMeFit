import { beforeAll, describe, expect, it } from 'vitest'
import type { PGlite } from '@electric-sql/pglite'
import { createTestDb, type TestDb } from './testDb'

// Two-step sign-in (spec T-102): with a verified code app, a sign-in without
// the code can't read or change the person's data.

let t: TestDb
let asha: string // turns two-step sign-in on
let ravi: string // never sets it up
let meena: string // started set-up but never typed the first code

const logFood = (db: PGlite, userId: string) =>
  db.query(
    `insert into food_logs (user_id, meal, food_id, food_name, grams, kcal, protein_g, carb_g, fat_g)
     values ($1, 'lunch', 'tmf:dish:dal-tadka', 'Dal tadka', 150, 111, 5.6, 16.7, 2.8)`,
    [userId],
  )
const count = async (db: PGlite, table: string) => (await db.query<{ n: number }>(`select count(*)::int as n from ${table}`)).rows[0].n

beforeAll(async () => {
  t = await createTestDb()
  asha = await t.signUp('asha@example.com')
  ravi = await t.signUp('ravi@example.com')
  meena = await t.signUp('meena@example.com')
  for (const id of [asha, ravi, meena]) await t.as(id, (db) => logFood(db, id))
  await t.db.query(`insert into auth.mfa_factors (user_id, status) values ($1, 'verified'), ($2, 'unverified')`, [asha, meena])
}, 30_000)

describe('two-step sign-in in the database (T-102)', () => {
  it('1. with a verified code app, a sign-in without the code sees none of their data', async () => {
    expect(await t.as(asha, (db) => count(db, 'food_logs'))).toBe(0)
    expect(await t.as(asha, (db) => count(db, 'profiles'))).toBe(0)
    expect(await t.as(asha, (db) => count(db, 'food_logs'), true)).toBe(1)
    expect(await t.as(asha, (db) => count(db, 'profiles'), true)).toBe(1)
  })

  it('2. without the code it can\'t add or change data either', async () => {
    await expect(t.as(asha, (db) => logFood(db, asha))).rejects.toThrow(/row-level security/)
    const changed = await t.as(asha, (db) => db.query(`update food_logs set grams = 999 where user_id = $1`, [asha]))
    expect(changed.affectedRows).toBe(0)
    await t.as(asha, (db) => logFood(db, asha), true)
    expect(await t.as(asha, (db) => count(db, 'food_logs'), true)).toBe(2)
  })

  it('3. people without a verified code app are not affected', async () => {
    expect(await t.as(ravi, (db) => count(db, 'food_logs'))).toBe(1)
    expect(await t.as(meena, (db) => count(db, 'food_logs'))).toBe(1)
    await t.as(meena, (db) => logFood(db, meena))
    expect(await t.as(meena, (db) => count(db, 'food_logs'))).toBe(2)
  })

  it('4. every table with row-level security has the rule', async () => {
    const missing = await t.db.query<{ relname: string }>(
      `select c.relname from pg_class c join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity
         and not exists (select 1 from pg_policy p where p.polrelid = c.oid and p.polname = 'two-step sign-in' and not p.polpermissive)`,
    )
    expect(missing.rows.map((r) => r.relname)).toEqual([])
  })
})
