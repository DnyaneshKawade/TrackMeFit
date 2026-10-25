import { beforeAll, describe, expect, it } from 'vitest'
import { createTestDb, type TestDb } from './testDb'
import { setRow } from '../training/supabaseStore'
import { workoutsToSave, type ReadResult } from '../training/importWorkouts'

// Bring in workouts (spec T-045): what the import saves fits the tables' rules.

let t: TestDb
let me: string

beforeAll(async () => {
  t = await createTestDb()
  me = await t.signUp('asha@example.com')
}, 30_000)

const read: ReadResult = {
  app: 'hevy',
  badRows: 0,
  workouts: [
    {
      date: '2024-01-05',
      name: 'Pull',
      note: 'x'.repeat(600),
      sets: [
        { exercise: 'Row', weightKg: 50, reps: 10, rir: 2, tag: 'drop', note: 'y'.repeat(300) },
        { exercise: 'Plank', weightKg: 0, reps: 0, rir: null, seconds: 60, distanceKm: 0.5 },
        { exercise: 'Carry', weightKg: 20, reps: 1, rir: null, seconds: 30, tag: 'failure' },
      ],
    },
  ],
}

describe('bring in workouts (T-045)', () => {
  it('6. saves sessions with our own ids, then their sets, within the tables’ limits', async () => {
    const [w] = workoutsToSave(read, new Map([['Row', 'barbell-row'], ['Plank', 'plank'], ['Carry', 'farmer-carry']]), new Set()).workouts
    await t.as(me, async (db) => {
      const id = crypto.randomUUID()
      await db.query('insert into workout_sessions (id, performed_on, note) values ($1, $2, $3)', [id, w.performedOn, w.note])
      for (const s of w.sets.map((x) => setRow(id, x))) {
        const cols = Object.keys(s)
        await db.query(`insert into set_logs (${cols.join(', ')}) values (${cols.map((_, i) => `$${i + 1}`).join(', ')})`, Object.values(s))
      }
      const r = await db.query<{ exercise_id: string; duration_sec: number | null; tag: string | null }>('select exercise_id, duration_sec, tag from set_logs where session_id = $1 order by exercise_id', [id])
      expect(r.rows).toEqual([
        { exercise_id: 'barbell-row', duration_sec: null, tag: 'drop' },
        { exercise_id: 'farmer-carry', duration_sec: null, tag: 'failure' },
        { exercise_id: 'plank', duration_sec: 60, tag: null },
      ])
    })
  })
})
