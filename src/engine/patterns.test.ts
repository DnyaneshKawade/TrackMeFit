// Spec T-192: plain patterns from the person's own logs.
import { describe, expect, it } from 'vitest'
import { patterns, type PatternFood } from './patterns'
import { shiftDate } from '../log/types'

// 2026-10-05 is a Monday. Four weeks of days.
const days = Array.from({ length: 28 }, (_, i) => shiftDate('2026-10-05', i))
const isWeekend = (d: string) => [0, 6].includes(new Date(`${d}T00:00:00`).getDay())
const day = (d: string, kcal: number, breakfastProtein = 5): PatternFood[] => [
  { loggedOn: d, meal: 'breakfast', kcal: kcal * 0.25, proteinG: breakfastProtein },
  { loggedOn: d, meal: 'lunch', kcal: kcal * 0.4, proteinG: 25 },
  { loggedOn: d, meal: 'dinner', kcal: kcal * 0.35, proteinG: 20 },
]

describe('patterns (T-192)', () => {
  it('1. weekends 450 calories higher and the low-protein meal are told plainly, with what they rest on', () => {
    const food = days.flatMap((d) => day(d, isWeekend(d) ? 2250 : 1800))
    const p = patterns(food, [], '2026-11-02')
    expect(p.map((x) => x.text)).toEqual(['On weekends you eat about 450 calories more than on weekdays.', 'Breakfast has the least protein: about 5 g.'])
    expect(p[0].basis).toBe('From 8 weekend days and 20 weekdays.')
  })

  it('2. small gaps, half-logged days and too few days say nothing', () => {
    expect(patterns(days.flatMap((d) => day(d, isWeekend(d) ? 1900 : 1800, 18)), [], '2026-11-02')).toEqual([])
    // Half-logged weekend days (under 600 calories) are left out.
    expect(patterns(days.flatMap((d) => day(d, isWeekend(d) ? 400 : 1800, 18)), [], '2026-11-02')).toEqual([])
    expect(patterns(day('2026-11-01', 3000), [], '2026-11-02')).toEqual([])
  })

  it('3. the day most skips fall on, and the most regular workout day', () => {
    const mondays = ['2026-10-05', '2026-10-12', '2026-10-19']
    const tuesdays = ['2026-10-06', '2026-10-13', '2026-10-20', '2026-10-27']
    const w = [...mondays.map((d) => ({ performedOn: d, skipped: {} })), { performedOn: '2026-10-08', skipped: {} }, ...tuesdays.map((d) => ({ performedOn: d }))]
    expect(patterns([], w, '2026-11-02')).toEqual([
      { id: 'skip-day', text: 'Most of your skipped workouts are on Monday.', basis: '3 of 4 skips.' },
      { id: 'train-day', text: 'Tuesday is your most regular workout day.', basis: '4 workouts on Tuesday.' },
      { id: 'move-day', text: 'Try moving your Monday workout to Wednesday.', basis: 'Wednesday is free: no workouts or skips there.' },
    ])
    expect(patterns([], w.slice(0, 2), '2026-11-02')).toEqual([])
  })

  it('4. a skipped day is offered a move only to a free day (T-232)', () => {
    // Skips on Monday; workouts on every other day but Sunday.
    const skipped = ['2026-10-05', '2026-10-12', '2026-10-19'].map((d) => ({ performedOn: d, skipped: {} }))
    const done = ['2026-10-06', '2026-10-07', '2026-10-08', '2026-10-09', '2026-10-10'].map((d) => ({ performedOn: d }))
    expect(patterns([], [...skipped, ...done], '2026-11-02').find((p) => p.id === 'move-day')?.text).toBe('Try moving your Monday workout to Sunday.')
    const week = ['2026-10-04', ...done.map((d) => d.performedOn)].map((d) => ({ performedOn: d }))
    expect(patterns([], [...skipped, ...week], '2026-11-02').some((p) => p.id === 'move-day')).toBe(false)
  })
})
