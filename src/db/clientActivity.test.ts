// Spec T-294: four weeks of activity per client, for the drop-off radar.
import { describe, expect, it } from 'vitest'
import { createTestDb } from './testDb'

type Row = { client_id: string; food_weeks: number[]; workout_weeks: number[]; last_check_in: string | null }

async function setup() {
  const t = await createTestDb()
  const coach = await t.signUp('coach@x.in', { role: 'coach' })
  const client = await t.signUp('asha@x.in')
  const code = await t.as(coach, (db) => db.query<{ code: string }>('insert into coach_invites default values returning code').then((r) => r.rows[0].code))
  await t.as(client, (db) => db.query('select join_coach($1)', [code]))
  return { t, coach, client }
}
const read = (t: Awaited<ReturnType<typeof createTestDb>>, who: string) =>
  t.as(who, (db) => db.query<Row>('select client_id, food_weeks, workout_weeks, last_check_in::text from client_activity(current_date)')).then((r) => r.rows)

describe('client activity (T-294)', () => {
  it('1. counts days with food and workouts in each of the last 4 weeks, this week first', async () => {
    const { t, coach, client } = await setup()
    for (const d of [0, 1, 2, 8, 9, 10, 11, 12, 15]) {
      await t.db.query(`insert into food_logs (user_id, logged_on, meal, food_id, food_name, grams, kcal, protein_g, carb_g, fat_g) values ($1, current_date - $2::int, 'lunch', 'x', 'Dal', 100, 100, 5, 10, 2)`, [client, d])
    }
    await t.db.query(`insert into food_logs (user_id, logged_on, meal, food_id, food_name, grams, kcal, protein_g, carb_g, fat_g) values ($1, current_date, 'dinner', 'y', 'Roti', 40, 100, 3, 20, 1)`, [client])
    await t.db.query(`insert into workout_sessions (user_id, performed_on) values ($1, current_date - 3), ($1, current_date - 22)`, [client])
    const rows = await read(t, coach)
    expect(rows).toHaveLength(1)
    expect(rows[0].client_id).toBe(client)
    expect(rows[0].food_weeks).toEqual([3, 5, 1, 0])
    expect(rows[0].workout_weeks).toEqual([1, 0, 0, 1])
    expect(rows[0].last_check_in).toBeNull()
  })

  it('2. people who are not the coach see nothing', async () => {
    const { t, client } = await setup()
    expect(await read(t, client)).toEqual([])
    expect(await read(t, await t.signUp('z@x.in'))).toEqual([])
  })
})
