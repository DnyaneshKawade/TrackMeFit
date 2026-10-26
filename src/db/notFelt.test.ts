import { beforeAll, describe, expect, it } from 'vitest'
import { createTestDb, type TestDb } from './testDb'

// "Didn't feel it in the muscle" (spec T-046b): feedback keeps those exercises.

describe('database (T-046b)', () => {
  let t: TestDb
  let me: string
  beforeAll(async () => {
    t = await createTestDb()
    me = await t.signUp('asha@example.com')
  }, 30_000)

  it('9. keeps the exercises not felt, empty by default, at most 20', async () => {
    await t.as(me, async (db) => {
      const id = (await db.query<{ id: string }>('insert into workout_sessions default values returning id')).rows[0].id
      await db.query(`insert into muscle_feedback (session_id, muscle, effort) values ($1, 'back', 'right')`, [id])
      await db.query(`insert into muscle_feedback (session_id, muscle, effort, not_felt_exercises) values ($1, 'chest', 'right', $2)`, [id, ['bench-press']])
      const r = await db.query<{ muscle: string; not_felt_exercises: string[] }>('select muscle, not_felt_exercises from muscle_feedback order by muscle')
      expect(r.rows).toEqual([{ muscle: 'back', not_felt_exercises: [] }, { muscle: 'chest', not_felt_exercises: ['bench-press'] }])
      await expect(db.query(`update muscle_feedback set not_felt_exercises = $1 where muscle = 'chest'`, [Array.from({ length: 21 }, (_, i) => `x${i}`)])).rejects.toThrow(/check/)
    })
  })
})
