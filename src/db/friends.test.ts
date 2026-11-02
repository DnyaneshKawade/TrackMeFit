import { beforeAll, describe, expect, it } from 'vitest'
import { createTestDb, type TestDb } from './testDb'

// Friends (spec T-145).

let t: TestDb
let asha: string
let ravi: string
let meena: string

type Friend = { link_id: string; friend_id: string; name: string; direction: string; status: string }
const friends = (id: string) => t.as(id, (db) => db.query<Friend>('select link_id, friend_id, name, direction, status from my_friends()')).then((r) => r.rows)
const code = (id: string) => t.as(id, (db) => db.query<{ my_friend_code: string }>('select my_friend_code()')).then((r) => r.rows[0].my_friend_code)
const follow = (id: string, c: string) => t.as(id, (db) => db.query('select follow_by_code($1)', [c]))
const workouts = (id: string, friend: string) =>
  t.as(id, (db) => db.query<{ name: string; sets: { exercise_id: string; reps: number }[] }>('select name, sets from friend_workouts($1)', [friend])).then((r) => r.rows)

beforeAll(async () => {
  t = await createTestDb()
  asha = await t.signUp('asha@example.com', { full_name: 'Asha Patil' })
  ravi = await t.signUp('ravi@example.com', { full_name: 'Ravi' })
  meena = await t.signUp('meena@example.com', { full_name: 'Meena' })
  const s = await t.as(asha, (db) => db.query<{ id: string }>(`insert into workout_sessions (performed_on, notes) values ('2026-10-29', 'felt tired') returning id`))
  await t.as(asha, (db) => db.query(`insert into set_logs (session_id, exercise_id, set_index, weight_kg, reps) values ($1, 'bench-press', 0, 50, 8), ($1, 'bench-press', 1, 50, 7)`, [s.rows[0].id]))
  await t.as(asha, (db) => db.query(`insert into workout_sessions (performed_on, skipped) values ('2026-10-30', true)`))
}, 30_000)

describe('friends (T-145)', () => {
  it('1. a friend code is made once; following asks first; workouts show only once allowed, without notes or skipped days', async () => {
    const c = await code(asha)
    expect(c).toMatch(/^[A-Z2-9]{8}$/)
    expect(await code(asha)).toBe(c)
    await expect(follow(asha, c)).rejects.toThrow(/your own code/)
    await expect(follow(ravi, 'NOPE1234')).rejects.toThrow(/no such friend code/)
    await follow(ravi, c.toLowerCase().replace(/(.{4})/, '$1-'))
    await follow(ravi, c) // asking twice changes nothing
    expect(await friends(ravi)).toEqual([expect.objectContaining({ friend_id: asha, name: 'Asha', direction: 'following', status: 'asked' })])
    await expect(workouts(ravi, asha)).rejects.toThrow(/not allowed/)

    const [ask] = await friends(asha)
    expect(ask).toMatchObject({ friend_id: ravi, name: 'Ravi', direction: 'follower', status: 'asked' })
    // Only Asha can answer her ask.
    await expect(t.as(ravi, (db) => db.query('select answer_follow($1, true)', [ask.link_id]))).rejects.toThrow(/no such ask/)
    await t.as(asha, (db) => db.query('select answer_follow($1, true)', [ask.link_id]))
    const seen = await workouts(ravi, asha)
    expect(seen).toEqual([{ name: 'Workout', sets: [expect.objectContaining({ exercise_id: 'bench-press', reps: 8 }), expect.objectContaining({ reps: 7 })] }])
    expect(JSON.stringify(seen)).not.toContain('tired')
    // Following is one way: Asha doesn't see Ravi's workouts.
    await expect(workouts(asha, ravi)).rejects.toThrow(/not allowed/)
    // Nobody reads the tables directly.
    await expect(t.as(meena, (db) => db.query('select * from friend_links'))).rejects.toThrow()
    await expect(t.as(meena, (db) => db.query('select * from friend_codes'))).rejects.toThrow()
  })

  it('2. a no removes the ask; either person ends a link; both are in the data download', async () => {
    await follow(meena, await code(asha))
    const ask = (await friends(asha)).find((f) => f.friend_id === meena)!
    await t.as(asha, (db) => db.query('select answer_follow($1, false)', [ask.link_id]))
    expect(await friends(meena)).toEqual([])
    const data = await t.db.query<{ export_my_data: { friend_codes: { code: string }; friend_links: unknown[] } }>('select person_data($1) as export_my_data', [asha])
    expect(data.rows[0].export_my_data.friend_links).toHaveLength(1)
    expect(data.rows[0].export_my_data.friend_codes.code).toMatch(/^[A-Z2-9]{8}$/)
    const link = (await friends(ravi))[0]
    await expect(t.as(meena, (db) => db.query('select end_follow($1)', [link.link_id]))).rejects.toThrow(/no such friend/)
    await t.as(asha, (db) => db.query('select end_follow($1)', [link.link_id]))
    expect(await friends(ravi)).toEqual([])
    await expect(workouts(ravi, asha)).rejects.toThrow(/not allowed/)
  })
})
