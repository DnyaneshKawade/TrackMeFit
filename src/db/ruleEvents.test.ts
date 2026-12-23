import { beforeAll, describe, expect, it } from 'vitest'
import { createTestDb, type TestDb } from './testDb'

// Measure our own set rules (spec T-178).

let t: TestDb
let owner: string
let asha: string
let ravi: string

const session = (id: string) => t.as(id, (db) => db.query<{ id: string }>('insert into workout_sessions default values returning id')).then((r) => r.rows[0].id)
const save = (id: string, sessionId: string, rule: string, performance: string, applied = true, muscle = 'chest') =>
  t.as(id, (db) =>
    db.query(
      `insert into set_rule_events (session_id, muscle, rule, sets_before, change, performance, applied) values ($1, $2, $3, 10, 1, $4, $5)
       on conflict (session_id, muscle) do nothing`,
      [sessionId, muscle, rule, performance, applied],
    ),
  )

beforeAll(async () => {
  t = await createTestDb()
  owner = await t.signUp('dk@example.com')
  asha = await t.signUp('asha@example.com')
  ravi = await t.signUp('ravi@example.com')
  await t.db.query(`insert into user_roles (user_id, level) values ($1, 'owner')`, [owner])
}, 30_000)

describe('set rule events (T-178)', () => {
  it('1. people save events only for their own workouts, once per muscle, see only their own, and get them in their data download', async () => {
    const mine = await session(asha)
    await save(asha, mine, 'healing', 'same')
    await save(asha, mine, 'hard', 'same') // a repeat save for chest is ignored
    await expect(save(ravi, mine, 'healing', 'same')).rejects.toThrow()
    await expect(t.as(ravi, (db) => db.query(`insert into set_rule_events (session_id, user_id, muscle, rule, sets_before, change, performance, applied) values ($1, $2, 'chest', 'x', 1, 0, 'up', true)`, [mine, asha]))).rejects.toThrow()
    await expect(save(asha, mine, 'healing', 'better', true, 'back')).rejects.toThrow()
    const rows = await t.as(asha, (db) => db.query<{ rule: string }>('select rule from set_rule_events'))
    expect(rows.rows.map((r) => r.rule)).toEqual(['healing'])
    expect((await t.as(ravi, (db) => db.query('select * from set_rule_events'))).rows).toEqual([])
    const data = await t.db.query<{ export_my_data: { set_rule_events: { rule: string }[] } }>('select person_data($1) as export_my_data', [asha])
    expect(data.rows[0].export_my_data.set_rule_events.map((e) => e.rule)).toEqual(['healing'])
  })

  it('2. owners see per rule how often it fired, was applied, and how the next workout went; others cannot', async () => {
    // Asha: healing (applied) then she was stronger; healing again, kept, then weaker.
    await save(asha, await session(asha), 'healing', 'up')
    await save(asha, await session(asha), 'healing', 'up', false)
    await save(asha, await session(asha), 'hard', 'down')
    // Ravi: healing on back, with no later workout yet.
    await save(ravi, await session(ravi), 'healing', 'same', true, 'back')
    const rows = await t.as(owner, (db) => db.query('select * from admin_rules(90)'), true)
    expect(rows.rows).toEqual([
      // healing: Asha's first (next: up), second (next: up), third kept (not counted), Ravi's (no next yet).
      { rule: 'healing', fired: 4, applied: 3, next_up: 2, next_same: 0, next_down: 0 },
      { rule: 'hard', fired: 1, applied: 1, next_up: 0, next_same: 0, next_down: 0 },
    ])
    await expect(t.as(asha, (db) => db.query('select * from admin_rules()'), true)).rejects.toThrow(/not allowed/)
  })
})
