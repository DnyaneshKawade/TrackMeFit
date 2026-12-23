import { beforeAll, describe, expect, it } from 'vitest'
import { createTestDb, type TestDb } from './testDb'

// Friends' feed and cheers (T-215).

let t: TestDb
let asha: string
let ravi: string
let meena: string
let upper: string

type Row = { session_id: string; name: string; title: string; set_count: number; exercise_ids: string[]; cheers: number; cheered: boolean; performed_on: string }
const feed = (id: string) => t.as(id, (db) => db.query<Row>('select * from friend_feed()')).then((r) => r.rows)
const cheer = (id: string, s: string, on = true) => t.as(id, (db) => db.query('select cheer_workout($1, $2)', [s, on]))
const cheersFor = (id: string) => t.as(id, (db) => db.query<{ name: string; title: string }>('select name, title from my_cheers()')).then((r) => r.rows)

beforeAll(async () => {
  t = await createTestDb()
  asha = await t.signUp('asha@example.com', { full_name: 'Asha Patil' })
  ravi = await t.signUp('ravi@example.com', { full_name: 'Ravi' })
  meena = await t.signUp('meena@example.com', { full_name: 'Meena' })
  const s = await t.as(asha, (db) => db.query<{ id: string }>(`insert into workout_sessions (performed_on) values ('2026-12-20') returning id`))
  upper = s.rows[0].id
  await t.as(asha, (db) =>
    db.query(
      `insert into set_logs (session_id, exercise_id, set_index, weight_kg, reps) values
       ($1, 'bench-press', 0, 50, 8), ($1, 'bench-press', 1, 50, 7), ($1, 'lat-pulldown', 2, 40, 10), ($1, 'squat', 3, 60, 5), ($1, 'deadlift', 4, 80, 5)`,
      [upper],
    ),
  )
  // An empty workout and a skipped day never show.
  await t.as(asha, (db) => db.query(`insert into workout_sessions (performed_on) values ('2026-12-21')`))
  await t.as(asha, (db) => db.query(`insert into workout_sessions (performed_on, skipped) values ('2026-12-22', true)`))
  const code = (await t.as(asha, (db) => db.query<{ c: string }>('select my_friend_code() as c'))).rows[0].c
  await t.as(ravi, (db) => db.query('select follow_by_code($1)', [code]))
  await t.as(meena, (db) => db.query('select follow_by_code($1)', [code]))
  const asks = (await t.as(asha, (db) => db.query<{ link_id: string; friend_id: string }>('select link_id, friend_id from my_friends()'))).rows
  // Ravi is allowed; Meena is still waiting.
  await t.as(asha, (db) => db.query('select answer_follow($1, true)', [asks.find((a) => a.friend_id === ravi)!.link_id]))
}, 30_000)

describe("friends' feed and cheers (T-215)", () => {
  it('1. an allowed friend sees real workouts, newest first, with sets counted and up to 3 exercises', async () => {
    const rows = await feed(ravi)
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ name: 'Asha', title: 'Workout', set_count: 5, exercise_ids: ['bench-press', 'lat-pulldown', 'squat'], cheers: 0, cheered: false })
    expect(await feed(meena)).toEqual([])
    expect(await feed(asha)).toEqual([])
  })

  it('2. a friend cheers once, can take it back, and the owner sees who cheered', async () => {
    await cheer(ravi, upper)
    await cheer(ravi, upper)
    expect((await feed(ravi))[0]).toMatchObject({ cheers: 1, cheered: true })
    expect(await cheersFor(asha)).toEqual([{ name: 'Ravi', title: 'Workout' }])
    await cheer(ravi, upper, false)
    expect((await feed(ravi))[0]).toMatchObject({ cheers: 0, cheered: false })
    await cheer(ravi, upper)
  })

  it('3. people not allowed cannot cheer, and nobody reads cheers directly', async () => {
    await expect(cheer(meena, upper)).rejects.toThrow(/not allowed/)
    await expect(cheer(asha, upper)).rejects.toThrow(/not allowed/)
    await expect(t.as(meena, (db) => db.query('select * from workout_cheers'))).rejects.toThrow()
    expect(await cheersFor(ravi)).toEqual([])
  })

  it('4. cheers stop while owners switch friends off', async () => {
    await t.db.query(`update app_settings set value = 'false' where key = 'feature:friends'`)
    await t.as(ravi, (db) => db.query('select cheer_workout($1, false)', [upper]))
    await expect(cheer(ravi, upper)).rejects.toThrow(/feature is off/)
    await t.db.query(`update app_settings set value = 'true' where key = 'feature:friends'`)
  })
})
