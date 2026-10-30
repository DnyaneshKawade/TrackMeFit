import { beforeAll, describe, expect, it } from 'vitest'
import { createTestDb, type TestDb } from './testDb'

// The owners' Today page and safety alerts (spec T-042c).

let t: TestDb
let owner: string
let editor: string
let asha: string
let ravi: string
let teen: string
let coach: string

const days = (n: number) => `current_date - ${n}`
const weigh = (id: string, ago: number, kg: number) => t.db.query(`insert into weigh_ins (user_id, measured_on, weight_kg) values ($1, ${days(ago)}, $2)`, [id, kg])

beforeAll(async () => {
  t = await createTestDb()
  owner = await t.signUp('dk@example.com')
  editor = await t.signUp('editor@example.com')
  asha = await t.signUp('asha@example.com', { full_name: 'Asha' })
  ravi = await t.signUp('ravi@example.com')
  teen = await t.signUp('teen@example.com', { full_name: 'Teen' })
  coach = await t.signUp('coach@example.com', { full_name: 'Coach Meera', role: 'coach' })
  await t.db.query(`insert into user_roles (user_id, level) values ($1, 'owner'), ($2, 'content')`, [owner, editor])
  await t.db.query(`update profiles set birth_date = current_date - interval '30 years' where id <> $1`, [teen])
  await t.db.query(`update profiles set birth_date = current_date - interval '16 years' where id = $1`, [teen])
  await t.db.query(`update auth.users set created_at = now() - interval '40 days' where id <> $1`, [teen])
  await t.db.query(`insert into coach_clients (coach_id, client_id, status) values ($1, $2, 'active')`, [coach, asha])
}, 30_000)

describe('owners Today page (T-042c1)', () => {
  it('1. counts sign-ups, active people, waiting work and space used', async () => {
    await t.db.query(`insert into food_logs (user_id, logged_on, food_id, food_name, grams, kcal, protein_g, carb_g, fat_g, meal) values ($1, current_date, 'x', 'Poha', 100, 180, 4, 30, 6, 'breakfast')`, [asha])
    await t.db.query(`insert into workout_sessions (user_id, performed_on) values ($1, ${days(3)})`, [ravi])
    await t.db.query(`insert into data_requests (person_id, note) values ($1, 'Help')`, [ravi])
    await expect(t.as(editor, (db) => db.query('select * from admin_today()'), true)).rejects.toThrow(/not allowed/)
    const row = (await t.as(owner, (db) => db.query<Record<string, number>>('select * from admin_today()'), true)).rows[0]
    expect(row).toMatchObject({ joined_today: 1, joined_week: 1, active_today: 1, active_week: 2, open_requests: 1, open_food_reports: 0, foods_waiting: 0, coaches_waiting: 0 })
    expect(Number(row.database_mb)).toBeGreaterThan(0)
  })
})

describe('safety alerts (T-042c4)', () => {
  it('2. a coach target under 1,200 calories, 3 weeks of fast loss, and a new sign-up under 18 are flagged', async () => {
    // A coach sets 1,100 calories for Asha. Ravi sets 1,150 for himself: no alert.
    await t.as(coach, (db) => db.query(`insert into diet_targets (user_id, kcal, protein_g, carb_g, fat_g) values ($1, 1100, 90, 110, 35)`, [asha]))
    await t.as(ravi, (db) => db.query(`insert into diet_targets (user_id, kcal, protein_g, carb_g, fat_g) values ($1, 1150, 90, 110, 35)`, [ravi]))
    // Asha loses about 1.5% a week for 3 weeks. Ravi loses fast once, then holds.
    for (const [ago, kg] of [[25, 80], [18, 78.8], [11, 77.6], [4, 76.4]] as const) await weigh(asha, ago, kg)
    for (const [ago, kg] of [[25, 80], [18, 77], [11, 77], [4, 76.9]] as const) await weigh(ravi, ago, kg)
    const rows = (await t.as(owner, (db) => db.query<Record<string, unknown>>('select kind, person, coach, kcal, weekly_loss, age, parent_ok from admin_safety_alerts()'), true)).rows
    expect(rows.map((r) => ({ ...r, weekly_loss: r.weekly_loss === null ? null : Number(r.weekly_loss) }))).toEqual([
      { kind: 'low target', person: 'Asha', coach: 'Coach Meera', kcal: 1100, weekly_loss: null, age: 30, parent_ok: false },
      { kind: 'fast loss', person: 'Asha', coach: 'Coach Meera', kcal: null, weekly_loss: 1.5, age: 30, parent_ok: false },
      { kind: 'under 18', person: 'Teen', coach: null, kcal: null, weekly_loss: null, age: 16, parent_ok: false },
    ])
    await expect(t.as(editor, (db) => db.query('select * from admin_safety_alerts()'), true)).rejects.toThrow(/not allowed/)
  })
})
