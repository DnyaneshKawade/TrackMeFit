import { beforeAll, describe, expect, it } from 'vitest'
import { createTestDb, type TestDb } from './testDb'

// Admin phase 2, foods (spec T-042b).

let t: TestDb
let owner: string
let editor: string
let asha: string
let ravi: string

const addFood = (id: string, name: string) =>
  t
    .as(id, (db) =>
      db.query<{ id: string }>(
        `insert into custom_foods (name, brand, state, kcal, protein_g, carb_g, fat_g) values ($1, 'Amma', 'cooked', 150, 6, 20, 5) returning id`,
        [name],
      ),
    )
    .then((r) => r.rows[0].id)
const asAdmin = <T>(id: string, sql: string, args: unknown[] = []) => t.as(id, (db) => db.query<T>(sql, args), true)

beforeAll(async () => {
  t = await createTestDb()
  owner = await t.signUp('dk@example.com')
  editor = await t.signUp('editor@example.com')
  asha = await t.signUp('asha@example.com')
  ravi = await t.signUp('ravi@example.com')
  await t.db.query(`insert into user_roles (user_id, level) values ($1, 'owner'), ($2, 'content')`, [owner, editor])
}, 30_000)

describe('foods people share (T-042b)', () => {
  it('1. approved foods become public with the reviewer recorded; rejected ones stay private', async () => {
    const poha = await addFood(asha, 'Amma’s poha')
    const upma = await addFood(asha, 'Rava upma')
    // People can only ask to share; they can't approve their own food.
    await expect(t.as(asha, (db) => db.query(`update custom_foods set share = 'approved' where id = $1`, [poha]))).rejects.toThrow(/only an admin/)
    await expect(t.as(asha, (db) => db.query(`update custom_foods set reviewed_at = now() where id = $1`, [poha]))).rejects.toThrow(/only an admin/)
    for (const id of [poha, upma]) await t.as(asha, (db) => db.query(`update custom_foods set share = 'waiting' where id = $1`, [id]))
    // A new food always starts private.
    const sneaky = await t.as(ravi, (db) =>
      db.query<{ share: string }>(`insert into custom_foods (name, state, kcal, protein_g, carb_g, fat_g, share) values ('X', 'raw', 1, 0, 0, 0, 'approved') returning share`),
    )
    expect(sneaky.rows[0].share).toBe('private')

    // Not an admin, or no second step: no queue.
    await expect(t.as(asha, (db) => db.query('select * from admin_food_queue()'), true)).rejects.toThrow(/not allowed/)
    await expect(t.as(editor, (db) => db.query('select * from admin_food_queue()'))).rejects.toThrow(/not allowed/)
    const queue = await asAdmin<{ id: string; name: string }>(editor, 'select id, name from admin_food_queue()')
    expect(queue.rows.map((r) => r.name)).toEqual(['Amma’s poha', 'Rava upma'])

    await expect(asAdmin(editor, `select admin_review_food($1, true, ' ')`, [poha])).rejects.toThrow(/reason is needed/)
    await asAdmin(editor, `select admin_review_food($1, true, 'Numbers match a home recipe')`, [poha])
    await asAdmin(editor, `select admin_review_food($1, false, 'Same as our rava upma')`, [upma])
    await expect(asAdmin(editor, `select admin_review_food($1, true, 'again')`, [upma])).rejects.toThrow(/not waiting/)

    // Everyone finds the approved copy, even people who are not signed in.
    const found = await t.as(null, (db) => db.query<{ id: string; source: string; name: string }>(`select id, source, name from search_foods('amma poha')`))
    expect(found.rows[0]).toEqual({ id: `member:${poha}`, source: 'community', name: 'Amma’s poha' })
    expect((await t.as(null, (db) => db.query(`select id from foods where name = 'Rava upma'`))).rows).toEqual([])

    const mine = await t.as(asha, (db) => db.query<{ name: string; share: string; review_note: string; reviewed_by: string }>('select name, share, review_note, reviewed_by from custom_foods order by name'))
    expect(mine.rows).toEqual([
      { name: 'Amma’s poha', share: 'approved', review_note: 'Numbers match a home recipe', reviewed_by: editor },
      { name: 'Rava upma', share: 'rejected', review_note: 'Same as our rava upma', reviewed_by: editor },
    ])
    const log = await asAdmin<{ action: string; admin_id: string }>(owner, `select action, admin_id from admin_log where action like '%food' order by id`)
    expect(log.rows).toEqual([
      { action: 'approve food', admin_id: editor },
      { action: 'reject food', admin_id: editor },
    ])
    // The reviewer's id stays out of the person's data download.
    const data = await t.db.query<{ export_my_data: { custom_foods: Record<string, unknown>[] } }>('select person_data($1) as export_my_data', [asha])
    expect(data.rows[0].export_my_data.custom_foods[0]).not.toHaveProperty('reviewed_by')
  })
})

describe('wrong-food reports (T-042b)', () => {
  it('2. people report a food once while open and see only their own; admins close them with a reason', async () => {
    const report = (id: string, problem = 'numbers') =>
      t.as(id, (db) => db.query(`insert into food_reports (food_id, food_name, problem, note) values ('poha', 'Poha', $1, 'Too many calories')`, [problem]))
    await report(asha)
    await expect(report(asha, 'name')).rejects.toThrow()
    await report(ravi)
    await expect(t.as(asha, (db) => db.query(`insert into food_reports (food_id, food_name, problem, status) values ('a', 'A', 'name', 'fixed')`))).rejects.toThrow()
    expect((await t.as(asha, (db) => db.query('select id from food_reports'))).rows).toHaveLength(1)

    const open = await asAdmin<{ id: string; reporters: number }>(editor, 'select id, reporters from admin_food_reports()')
    expect(open.rows.map((r) => r.reporters)).toEqual([2, 2])
    await asAdmin(editor, `select admin_close_food_report($1, true, 'Fixed calories')`, [open.rows[0].id])
    await expect(asAdmin(editor, `select admin_close_food_report($1, true, 'Again')`, [open.rows[0].id])).rejects.toThrow(/report not open/)
    await asAdmin(editor, `select admin_close_food_report($1, false, 'Numbers are right')`, [open.rows[1].id])
    expect((await asAdmin(editor, 'select id from admin_food_reports()')).rows).toEqual([])
    // Closed, so the person can report it again.
    await report(asha, 'portions')
    const data = await t.db.query<{ export_my_data: { food_reports: { status: string }[] } }>('select person_data($1) as export_my_data', [asha])
    expect(data.rows[0].export_my_data.food_reports.map((r) => r.status)).toEqual(['fixed', 'open'])
  })
})

describe('searches, food fixes and popular exercises (T-042b)', () => {
  it('3. searches that found nothing are counted by words only, never by person', async () => {
    for (const q of ['Thalipeeth!', 'thalipeeth', 'ab', 'Sabudana vada']) await t.as(asha, (db) => db.query('select note_food_miss($1)', [q]))
    await t.as(null, (db) => db.query(`select note_food_miss('anon search')`)).catch(() => undefined)
    await expect(t.as(asha, (db) => db.query('select * from food_search_misses'))).rejects.toThrow()
    const misses = await asAdmin<{ q: string; times: number }>(editor, 'select q, times from admin_food_misses()')
    expect(misses.rows).toEqual([
      { q: 'thalipeeth', times: 2 },
      { q: 'sabudana vada', times: 1 },
    ])
  })

  it('4. an admin fixes the name and numbers of one of our foods; the log keeps before and after', async () => {
    await t.db.query(
      `insert into foods (id, name, source, state, kcal, protein_g, carb_g, fat_g, search_name, search_terms) values ('dish:poha', 'Poha', 'trackMeFit', 'cooked', 300, 5, 40, 8, 'poha', 'poha')`,
    )
    await expect(t.as(asha, (db) => db.query(`update foods set kcal = 1 where id = 'dish:poha'`))).rejects.toThrow()
    expect((await t.db.query<{ kcal: string }>(`select kcal from foods where id = 'dish:poha'`)).rows[0].kcal).toBe('300')
    await expect(asAdmin(editor, `select admin_edit_food('dish:poha', 'Kanda poha', 2000, 5, 30, 6, 'Label')`)).rejects.toThrow(/not valid/)
    await asAdmin(editor, `select admin_edit_food('dish:poha', 'Kanda poha', 180, 4, 30, 6, 'Recipe check')`)
    const found = await t.as(null, (db) => db.query<{ id: string; kcal: string }>(`select id, kcal from search_foods('kanda poha')`))
    expect(found.rows[0]).toEqual({ id: 'dish:poha', kcal: '180' })
    const log = await asAdmin<{ details: { before: { kcal: number }; after: { kcal: number } } }>(owner, `select details from admin_log where action = 'edit food'`)
    expect([log.rows[0].details.before.kcal, log.rows[0].details.after.kcal]).toEqual([300, 180])
  })

  it('5. own exercises added by 3 or more people show by name and count only', async () => {
    const people = [asha, ravi, owner, editor]
    for (const [i, id] of people.entries()) {
      await t.as(id, (db) => db.query(`insert into custom_exercises (name, primary_muscle, equipment, isolation) values ($1, 'quads', 'machine', false)`, [i % 2 ? 'Sissy squat' : ' sissy squat ']))
      if (i < 2) await t.as(id, (db) => db.query(`insert into custom_exercises (name, primary_muscle, equipment, isolation) values ('Asha secret move', 'chest', 'machine', false)`))
    }
    const rows = await asAdmin<{ name: string; people: number }>(editor, 'select name, people from admin_popular_exercises()')
    expect(rows.rows).toEqual([{ name: 'sissy squat', people: 4 }])
  })
})
