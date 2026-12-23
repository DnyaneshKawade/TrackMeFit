import { beforeAll, describe, expect, it } from 'vitest'
import { createTestDb, type TestDb } from './testDb'

// Feedback and "who comes back" (spec T-140a).

let t: TestDb
let owner: string
let asha: string
let ravi: string

const IST = "(created_at + interval '5 hours 30 minutes')::date"

beforeAll(async () => {
  t = await createTestDb()
  owner = await t.signUp('dk@example.com')
  asha = await t.signUp('asha@example.com', { full_name: 'Asha' })
  ravi = await t.signUp('ravi@example.com', { full_name: 'Ravi' })
  const mira = await t.signUp('mira@example.com')
  const coach = await t.signUp('coach@example.com', { role: 'coach' })
  await t.db.query(`insert into user_roles (user_id, level) values ($1, 'owner')`, [owner])
  // Asha, Ravi and the coach joined 30 days ago; Mira joined 3 days ago.
  await t.db.query(`update auth.users set created_at = now() - interval '30 days' where id = any($1)`, [[asha, ravi, coach, owner]])
  await t.db.query(`update auth.users set created_at = now() - interval '3 days' where id = $1`, [mira])
  // Asha comes back in week 2 (food) and week 4 (a weigh-in). The coach logs too, but isn't counted.
  for (const id of [asha, coach])
    await t.db.query(
      `insert into food_logs (user_id, logged_on, meal, food_id, food_name, grams, kcal, protein_g, carb_g, fat_g)
       select $1, ${IST} + 9, 'lunch', 'x', 'Dal', 100, 120, 7, 18, 2 from auth.users where id = $1`,
      [id],
    )
  await t.db.query(`insert into weigh_ins (user_id, measured_on, weight_kg) select $1, ${IST} + 23, 64 from auth.users where id = $1`, [asha])
}, 30_000)

describe('feedback (T-140a)', () => {
  it('1. people send feedback for themselves, see only their own, and it is in their data download', async () => {
    await t.as(asha, (db) => db.query(`insert into feedback (kind, note) values ('idea', 'Please add water tracking')`))
    await t.as(ravi, (db) => db.query(`insert into feedback (kind, note) values ('problem', 'Search is slow')`))
    await expect(t.as(ravi, (db) => db.query(`insert into feedback (person_id, kind, note) values ($1, 'other', 'x')`, [asha]))).rejects.toThrow()
    await expect(t.as(ravi, (db) => db.query(`insert into feedback (kind, note) values ('other', '  ')`))).rejects.toThrow()
    await expect(t.as(ravi, (db) => db.query(`insert into feedback (kind, note) values ('rant', 'x')`))).rejects.toThrow()
    const mine = await t.as(asha, (db) => db.query<{ note: string }>('select note from feedback'))
    expect(mine.rows.map((r) => r.note)).toEqual(['Please add water tracking'])
    const data = await t.db.query<{ export_my_data: { feedback: { note: string }[] } }>('select person_data($1) as export_my_data', [asha])
    expect(data.rows[0].export_my_data.feedback.map((f) => f.note)).toEqual(['Please add water tracking'])
  })

  it('2. owners read all feedback newest first, a page at a time; others cannot', async () => {
    const page = await t.as(owner, (db) => db.query<{ email: string; kind: string; created_at: string; id: string }>('select * from admin_feedback(null, null, 1)'), true)
    expect(page.rows.map((r) => [r.email, r.kind])).toEqual([['ravi@example.com', 'problem']])
    const next = await t.as(owner, (db) => db.query<{ email: string }>('select * from admin_feedback($1, $2, 50)', [page.rows[0].created_at, page.rows[0].id]), true)
    expect(next.rows.map((r) => r.email)).toEqual(['asha@example.com'])
    await expect(t.as(asha, (db) => db.query('select * from admin_feedback()'), true)).rejects.toThrow(/not allowed/)
    await expect(t.as(owner, (db) => db.query('select * from admin_feedback()'))).rejects.toThrow(/not allowed/)
  })

  it('3. "who comes back" counts week 2 and week 4 by the week people joined, and only weeks that have passed', async () => {
    const rows = await t.as(
      owner,
      (db) => db.query<{ joined: number; reached_2: number; back_2: number; reached_4: number; back_4: number }>('select * from admin_come_back(8) order by week_start'),
      true,
    )
    // DK, Asha and Ravi joined 30 days ago; the coach is not counted. Mira's weeks haven't passed.
    expect(rows.rows).toEqual([
      { week_start: expect.anything(), joined: 3, reached_2: 3, back_2: 1, reached_4: 3, back_4: 1 },
      { week_start: expect.anything(), joined: 1, reached_2: 0, back_2: 0, reached_4: 0, back_4: 0 },
    ])
    await expect(t.as(asha, (db) => db.query('select * from admin_come_back()'), true)).rejects.toThrow(/not allowed/)
  })
})
