// Spec T-149: "Your week" and "Your month" cards.
import { describe, expect, it } from 'vitest'
import { lastPeriods, periodCard, periodCards, periodsToRead, type PeriodInput } from './weekCard'
import { weekStart } from '../log/week'
import { shiftDate } from '../log/types'

const week: PeriodInput = { kind: 'week', start: '2026-10-12', end: '2026-10-18', foodDays: 6, workouts: 3, proteinDays: 5, weighIns: [], goal: 'lose' }
const daily = (from: string, n: number, kg: (k: number) => number) => Array.from({ length: n }, (_, k) => ({ date: shiftDate(from, k), kg: kg(k) }))

describe('T-149 week and month cards', () => {
  it('1. wins come first: food days, workouts, protein days and weight toward the goal', () => {
    const c = periodCard({ ...week, weighIns: daily('2026-09-20', 29, (k) => 80 - k * 0.1) })
    expect(c.title).toBe('Your week')
    expect(c.id).toBe('week-2026-10-12')
    expect(c.wins.slice(0, 3)).toEqual(['You logged food on 6 days.', 'You did 3 workouts.', 'You reached your protein goal on 5 days.'])
    expect(c.wins[3]).toMatch(/^Your average weight went down \d\.\d kg\.$/)
  })

  it('2. weight away from the goal is not a win, and an empty week is a fresh start', () => {
    const up = periodCard({ ...week, weighIns: daily('2026-09-20', 29, (k) => 80 + k * 0.1) })
    expect(up.wins.join(' ')).not.toMatch(/weight/)
    const empty = periodCard({ ...week, foodDays: 0, workouts: 0, proteinDays: 0 })
    expect(empty.wins).toEqual(['A new week is a fresh start.'])
    expect(empty.next).not.toMatch(/miss|only|fail/i)
  })

  it('3. one next step: food days first, then protein, then workouts', () => {
    expect(periodCard({ ...week, foodDays: 3 }).next).toBe('Try to log food on 5 days this week. It helps the app learn your body.')
    expect(periodCard({ ...week, proteinDays: 2 }).next).toBe('Try to reach your protein goal on one more day. Protein keeps your muscle.')
    expect(periodCard({ ...week, workouts: 1 }).next).toBe('Try to fit in 2 workouts this week. Strong muscles help at any weight.')
    expect(periodCard(week).next).toBe('Keep the same plan this week. It is working.')
  })

  it('4. the month card shows the weight before and after', () => {
    const c = periodCard({ ...week, kind: 'month', start: '2026-09-01', end: '2026-09-30', foodDays: 25, workouts: 10, proteinDays: 22, weighIns: daily('2026-08-25', 37, (k) => 82 - k * 0.05) })
    expect(c.title).toBe('Your month')
    expect(c.id).toBe('month-2026-09-01')
    expect(c.before).toMatch(/^1 Sept?: \d\d\.\d kg$/)
    expect(c.after).toMatch(/^30 Sept?: \d\d\.\d kg$/)
    expect(periodCard(week).before).toBeUndefined()
    expect(lastPeriods('2026-10-01', weekStart, shiftDate)).toEqual({ week: { start: '2026-09-21', end: '2026-09-27' }, month: { start: '2026-09-01', end: '2026-09-30' } })
  })
})

describe('T-149 counting', () => {
  it('6. one read counts each period; skipped days and empty periods are left out', () => {
    const { periods, from, to } = periodsToRead('2026-10-03', weekStart, shiftDate)
    expect([from, to]).toEqual(['2026-09-01', '2026-09-30'])
    const food = [
      { loggedOn: '2026-09-02', proteinG: 50 },
      { loggedOn: '2026-09-02', proteinG: 50 },
      { loggedOn: '2026-09-23', proteinG: 40 },
    ]
    const sessions = [{ performedOn: '2026-09-22' }, { performedOn: '2026-09-24', skipped: {} }]
    const [m, w] = periodCards(periods, food, sessions, [], 100, null)
    expect(m.wins).toEqual(['You logged food on 2 days.', 'You did 1 workout.', 'You reached your protein goal on 1 day.'])
    expect(w.wins).toEqual(['You logged food on 1 day.', 'You did 1 workout.'])
    expect(periodsToRead('2026-10-25', weekStart, shiftDate).periods.map((p) => p.kind)).toEqual(['week'])
    expect(periodCards(periods, [], [], [], null, null)).toEqual([])
  })
})
