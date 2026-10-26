import { describe, expect, it } from 'vitest'
import { learnLandmarks, muscleWeeks, type MuscleWeek } from './learnedLandmarks'
import { LANDMARKS, type Performance } from './training'
import type { ExerciseInfo } from './volumeHistory'

const chest = LANDMARKS.chest // mev 10, mavHigh 20, mrv 22
const weeks = (rows: [number, Performance | null][]): MuscleWeek[] => rows.map(([sets, change], i) => ({ week: `w${String(i).padStart(2, '0')}`, sets, change }))

describe('each person’s own set numbers (T-046b)', () => {
  it('1. needs 8 weeks before any number moves', () => {
    const r = learnLandmarks('chest', weeks([[16, 'down'], [18, 'down'], [12, 'up']]), chest)
    expect(r).toEqual({ landmarks: chest, reasons: [] })
  })

  it('2. weaker two weeks in a row after the same sets, twice, sets the top', () => {
    const r = learnLandmarks(
      'chest',
      weeks([[12, 'up'], [14, 'up'], [16, null], [17, 'down'], [12, 'down'], [12, 'up'], [14, 'up'], [16, 'same'], [17, 'down'], [12, 'down']]),
      chest,
    )
    expect(r.landmarks).toMatchObject({ mrv: 16, mavHigh: 14, mev: 10 })
    expect(r.reasons).toEqual(['Your chest got weaker twice after about 16 sets a week. So your top is now 16.'])
  })

  it('3. a top never moves more than 30%, and stays above the lowest', () => {
    const low = learnLandmarks('chest', weeks([[6, 'same'], [3, 'down'], [3, 'down'], [6, 'same'], [3, 'down'], [3, 'down'], [6, 'same'], [6, 'same']]), chest)
    expect(low.landmarks.mrv).toBe(15)
  })

  it('4. growing on few sets, three times, lowers the lowest', () => {
    const r = learnLandmarks('chest', weeks([[8, 'up'], [8, 'up'], [9, 'up'], [10, 'same'], [10, 'same'], [10, 'up'], [12, 'same'], [12, 'same']]), chest)
    expect(r.landmarks.mev).toBe(8)
    expect(r.reasons).toEqual(['Your chest grew on just 8 sets a week. So your lowest is now 8.'])
  })

  it('5. reads weekly sets and strength changes from workouts', () => {
    const info: ExerciseInfo = (id) => (id === 'bench' ? { primary: 'chest', secondary: ['triceps'], load: true } : null)
    const s = (performedOn: string, kg: number) => ({ performedOn, sets: [{ exerciseId: 'bench', weightKg: kg, reps: 8 }, { exerciseId: 'bench', weightKg: kg, reps: 8 }, { exerciseId: 'bench', weightKg: 20, reps: 10, tag: 'warmup' as const }] })
    expect(muscleWeeks([s('2026-10-05', 60), s('2026-10-12', 65), s('2026-10-19', 65), s('2026-10-26', 60)], 'chest', info)).toEqual([
      { week: '2026-10-05', sets: 2, change: null },
      { week: '2026-10-12', sets: 2, change: 'up' },
      { week: '2026-10-19', sets: 2, change: 'same' },
      { week: '2026-10-26', sets: 2, change: 'down' },
    ])
    expect(muscleWeeks([s('2026-10-05', 60)], 'triceps', info)).toEqual([{ week: '2026-10-05', sets: 1, change: null }])
  })
})
