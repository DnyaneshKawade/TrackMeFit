import { beforeAll, describe, expect, it } from 'vitest'
import { createTestDb, type TestDb } from './testDb'

// The owners' Growth page (spec T-042c2): counts only.

let t: TestDb
let owner: string

beforeAll(async () => {
  t = await createTestDb()
  owner = await t.signUp('dk@example.com')
  await t.db.query(`insert into user_roles (user_id, level) values ($1, 'owner')`, [owner])
  const ids: string[] = []
  for (const name of ['a', 'b', 'c', 'd']) ids.push(await t.signUp(`${name}@example.com`))
  const [a, b, c, d] = ids
  // a and b joined 20 days ago; c 3 days ago; d 60 days ago (outside the 30 days).
  await t.db.query(`update auth.users set created_at = now() - interval '20 days' where id = any($1)`, [[a, b]])
  await t.db.query(`update auth.users set created_at = now() - interval '3 days' where id = $1`, [c])
  await t.db.query(`update auth.users set created_at = now() - interval '60 days' where id = any($1)`, [[d, owner]])
  await t.db.query(`update profiles set birth_date = '1990-01-01' where id = any($1)`, [[a, b, c]])
  // a logs food on day 1 and comes back in week 2; b only logs a workout on day 1.
  await t.db.query(`insert into food_logs (user_id, logged_on, meal, food_id, food_name, grams, kcal, protein_g, carb_g, fat_g) values
    ($1, current_date - 19, 'lunch', 'x', 'Dal', 100, 100, 5, 10, 2), ($1, current_date - 10, 'lunch', 'x', 'Dal', 100, 100, 5, 10, 2)`, [a])
  await t.db.query(`insert into workout_sessions (user_id, performed_on) values ($1, current_date - 19)`, [b])
  await t.db.query(`insert into weigh_ins (user_id, measured_on, weight_kg) values ($1, current_date - 2, 70)`, [c])
  await t.db.query(`insert into meal_plans (user_id, plan) values ($1, '{}')`, [a])
}, 30_000)

describe('owners Growth page (T-042c2)', () => {
  it('1. steps from sign-up to week 2, and feature use, match a seeded database', async () => {
    const row = (await t.as(owner, (db) => db.query<Record<string, number>>('select * from admin_growth(30)'), true)).rows[0]
    expect(row).toEqual({
      joined: 3, set_up: 3, logged_food: 1, logged_workout: 1, logged_weight: 1, reached_week_2: 2, back_week_2: 1,
      people: 5, meal_plans: 1, photos: 0, coached: 0, friends: 0,
    })
    await expect(t.as(owner, (db) => db.query('select * from admin_growth()'))).rejects.toThrow(/not allowed/)
  })
})
