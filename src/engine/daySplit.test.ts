import { describe, expect, it } from 'vitest'
import { splitDay, weekdayOf } from './daySplit'

const base = { kcal: 2000, proteinG: 120, carbG: 220, fatG: 60 }
// 2026-10-26 is a Monday.
const MON = '2026-10-26'
const TUE = '2026-10-27'

describe('more on training days (T-047)', () => {
  it('1. training days get 10% more from carbs, rest days less, and the week adds up the same', () => {
    expect(weekdayOf(MON)).toBe(0)
    const train = splitDay(base, MON, [0, 2, 4], 'male')
    const rest = splitDay(base, TUE, [0, 2, 4], 'male')
    expect(train).toEqual({ kind: 'training', values: { ...base, kcal: 2200, carbG: 270 }, reason: 'Training day: 200 more calories, from carbs. Your week adds up the same.' })
    expect(rest).toEqual({ kind: 'rest', values: { ...base, kcal: 1850, carbG: 183 }, reason: 'Rest day: 150 fewer calories, from carbs. Training days get more.' })
    expect(3 * train.values.kcal + 4 * rest.values.kcal).toBe(7 * 2000)
  })

  it('2. no days, or every day, keeps one target', () => {
    expect(splitDay(base, MON, [], 'male').kind).toBe('same')
    expect(splitDay(base, MON, [0, 1, 2, 3, 4, 5, 6], 'male').values).toBe(base)
  })

  it('3. rest days never go under the lowest safe calories without a coach', () => {
    const low = { ...base, kcal: 1300 }
    expect(splitDay(low, TUE, [0, 2, 4, 5], 'female').values.kcal).toBe(1200)
    expect(splitDay(low, MON, [0, 2, 4, 5], 'female').values.kcal).toBe(1380)
    expect(splitDay({ ...base, kcal: 1500 }, TUE, [0], 'male')).toMatchObject({ kind: 'same', reason: expect.stringMatching(/lowest safe/) })
    // A coach's target has no floor here.
    expect(splitDay({ ...base, kcal: 1500 }, TUE, [0], 'male', true).values.kcal).toBe(1470)
  })
})
