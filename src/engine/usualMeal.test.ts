// Spec T-191: the person's usual meal, from their own log.
import { describe, expect, it } from 'vitest'
import { usualMeal } from './usualMeal'
import type { LogEntry } from '../log/types'

let n = 0
const e = (loggedOn: string, foodId: string, meal: LogEntry['meal'] = 'breakfast', over: Partial<LogEntry> = {}): LogEntry => ({
  id: `e${++n}`, loggedOn, meal, foodId, foodName: foodId, grams: 100, kcal: 100, proteinG: 3, carbG: 10, fatG: 2, ...over,
})

describe('usual meal (T-191)', () => {
  it('1. the same foods for a meal on 3 days are offered again, newest amounts, with a reason', () => {
    const log = [
      e('2026-11-01', 'chai', 'breakfast', { grams: 150 }), e('2026-11-01', 'poha'),
      e('2026-10-31', 'poha'), e('2026-10-31', 'chai'),
      e('2026-10-30', 'upma'),
      e('2026-10-29', 'chai'), e('2026-10-29', 'poha'),
      e('2026-10-29', 'dal', 'lunch'),
    ]
    const u = usualMeal(log, 'breakfast', '2026-11-02', 'Breakfast')!
    expect(u.entries.map((x) => [x.foodId, x.grams])).toEqual([['chai', 150], ['poha', 100]])
    expect(u.reason).toBe('You had this for breakfast on 3 recent days.')
  })

  it('2. fewer than 3 days, today, plan ticks and a different meal give nothing', () => {
    const two = [e('2026-11-01', 'chai'), e('2026-10-31', 'chai'), e('2026-11-02', 'chai'), e('2026-10-30', 'chai', 'breakfast', { planItem: 'p1' })]
    expect(usualMeal(two, 'breakfast', '2026-11-02', 'Breakfast')).toBeNull()
    expect(usualMeal([e('2026-11-01', 'dal'), e('2026-10-31', 'dal'), e('2026-10-30', 'dal')], 'dinner', '2026-11-02', 'Dinner')).toBeNull()
  })
})
