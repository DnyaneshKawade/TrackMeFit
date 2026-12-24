import { beforeAll, describe, expect, it } from 'vitest'
import { createTestDb, type TestDb } from './testDb'

// Feature switches, the report, and no raw download (spec T-187).

let t: TestDb
let owner: string
let asha: string
let ravi: string

beforeAll(async () => {
  t = await createTestDb()
  owner = await t.signUp('dk@example.com')
  asha = await t.signUp('asha@example.com')
  ravi = await t.signUp('ravi@example.com')
  await t.db.query(`insert into user_roles (user_id, level) values ($1, 'owner')`, [owner])
}, 30_000)

const report = (id: string, from: string | null, to: string) =>
  t.as(id, (db) => db.query<{ r: Record<string, Record<string, unknown>> }>('select my_report($1, $2) as r', [from, to])).then((x) => x.rows[0].r)

describe('feature switches (T-187)', () => {
  it('1. every feature starts on; only owners switch one, with a reason, and it is logged', async () => {
    const rows = await t.as(asha, (db) => db.query<{ key: string; value: boolean }>(`select key, value from app_settings where key like 'feature:%' order by key`))
    expect(rows.rows.map((r) => r.key)).toEqual([
      'feature:barcode scan', 'feature:bring in weights', 'feature:challenges', 'feature:coach messages', 'feature:download my report',
      'feature:friends', 'feature:gyms', 'feature:phone alerts', 'feature:progress photos', 'feature:share a workout',
    ])
    expect(rows.rows.every((r) => r.value === true)).toBe(true)
    await expect(t.as(asha, (db) => db.query(`select admin_set_switch('feature:friends', false, 'test')`))).rejects.toThrow()
    await expect(t.as(owner, (db) => db.query(`select admin_set_switch('feature:nothing', false, 'test')`), true)).rejects.toThrow(/switch not valid/)
    await t.as(owner, (db) => db.query(`select admin_set_switch('feature:friends', false, 'Fixing a bug')`), true)
    const log = await t.db.query<{ reason: string }>(`select reason from admin_log where action = 'set switch' order by at desc limit 1`)
    expect(log.rows[0].reason).toBe('Fixing a bug')
  })

  it('2. the database refuses new work for a feature that is off', async () => {
    await t.as(owner, (db) => db.query(`select admin_set_switch('feature:progress photos', false, 'Storage full')`), true)
    await expect(t.as(asha, (db) => db.query(`insert into progress_photos (taken_on, pose, path) values ('2026-10-01', 'front', $1 || '/a.jpg')`, [asha]))).rejects.toThrow(/feature is off: progress photos/)
    await t.as(owner, (db) => db.query(`select admin_set_switch('feature:progress photos', true, 'Fixed')`), true)
    await t.as(asha, (db) => db.query(`insert into progress_photos (taken_on, pose, path) values ('2026-10-01', 'front', $1 || '/a.jpg')`, [asha]))
  })
})

describe('the report (T-188)', () => {
  it('3. sums food, workouts and progress for a period, only for the person', async () => {
    await t.as(asha, async (db) => {
      await db.query(`insert into diet_targets (user_id, starts_on, kcal, protein_g, carb_g, fat_g) values ($1, '2026-09-01', 1800, 100, 200, 60)`, [asha])
      for (const [day, kcal] of [['2026-10-01', 1750], ['2026-10-02', 2400], ['2026-08-01', 1000]] as const)
        await db.query(`insert into food_logs (logged_on, meal, food_id, food_name, grams, kcal, protein_g, carb_g, fat_g) values ($1, 'lunch', 'tmf:dish:roti', 'Roti', 100, $2, 50, 50, 10)`, [day, kcal])
      const s = await db.query<{ id: string }>(`insert into workout_sessions (performed_on) values ('2026-10-02') returning id`)
      await db.query(`insert into set_logs (session_id, exercise_id, set_index, weight_kg, reps, tag) values ($1, 'bench-press', 0, 20, 10, 'warmup'), ($1, 'bench-press', 1, 40, 8, null), ($1, 'bench-press', 2, 42.5, 6, null)`, [s.rows[0].id])
      await db.query(`insert into workout_sessions (performed_on) values ('2026-10-03')`)
      await db.query(`insert into weigh_ins (measured_on, weight_kg) values ('2026-10-01', 70.4), ('2026-10-15', 69.1)`)
      await db.query(`insert into measurements (measured_on, waist_cm) values ('2026-10-01', 86)`)
    })
    const r = await report(asha, '2026-09-25', '2026-10-24')
    expect(r.food).toMatchObject({ days: 2, avg_kcal: 2075, avg_protein: 50, days_with_target: 2, days_near_target: 1, target: { kcal: 1800, protein_g: 100 } })
    expect(r.food.top_foods).toEqual([{ name: 'Roti', times: 2 }])
    // The empty workout does not count; the warm-up set is left out.
    expect(r.workouts).toMatchObject({ count: 1, sets: 2, best: [{ exercise_id: 'bench-press', kg: 42.5, sets: 2 }] })
    expect(r.progress).toMatchObject({ weigh_ins: 2, first_weight: { kg: 70.4 }, last_weight: { kg: 69.1 }, first_waist: { cm: 86 }, photos: 1 })
    expect((await report(asha, null, '2026-10-24')).food.days).toBe(3)
    expect((await report(ravi, null, '2026-10-24')).food.days).toBe(0)
    await expect(t.as(null, (db) => db.query(`select my_report(null, '2026-10-24')`))).rejects.toThrow()
  })

  it('4. the report is refused while its switch is off', async () => {
    await t.as(owner, (db) => db.query(`select admin_set_switch('feature:download my report', false, 'Checking numbers')`), true)
    await expect(report(asha, null, '2026-10-24')).rejects.toThrow(/feature is off/)
    await t.as(owner, (db) => db.query(`select admin_set_switch('feature:download my report', true, 'Done')`), true)
  })
})

describe('no raw download (T-189)', () => {
  it('5. people cannot download their raw data; owners read it for a summary request, logged', async () => {
    await expect(t.as(asha, (db) => db.query('select export_my_data()'))).rejects.toThrow(/permission denied/)
    await expect(t.as(asha, (db) => db.query('select person_data($1)', [asha]))).rejects.toThrow(/permission denied/)
    await expect(t.as(asha, (db) => db.query(`select admin_person_data($1, 'x')`, [ravi]))).rejects.toThrow()
    const out = await t.as(owner, (db) => db.query<{ d: { food_logs: unknown[] } }>(`select admin_person_data($1, 'Summary request') as d`, [asha]), true)
    expect(out.rows[0].d.food_logs).toHaveLength(3)
    const log = await t.db.query<{ action: string }>(`select action from admin_log where target_id = $1 order by at desc limit 1`, [asha])
    expect(log.rows[0].action).toBe('read person data')
    await t.as(asha, (db) => db.query(`insert into data_requests (note, kind) values ('Send me a summary of my data', 'summary')`))
  })
})
