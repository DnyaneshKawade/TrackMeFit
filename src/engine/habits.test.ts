import { describe, expect, it } from 'vitest'
import { checkHabit, habitLine, lastWeek, streak } from './habits'

// Spec T-289: coach habits.

describe('habit engine (T-289)', () => {
  it('4. counts the streak, even before today is ticked', () => {
    expect(streak(['2026-12-23', '2026-12-24', '2026-12-25'], '2026-12-25')).toBe(3)
    expect(streak(['2026-12-23', '2026-12-24'], '2026-12-25')).toBe(2)
    expect(streak(['2026-12-22'], '2026-12-25')).toBe(0)
    expect(lastWeek(['2026-12-18', '2026-12-19', '2026-12-25'], '2026-12-25')).toBe(2)
  })
  it('5. tells the coach what to do, with a reason', () => {
    const days = ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25']
    expect(habitLine({ id: 'a', body: 'Walk', done: days }, '2026-12-25')).toEqual({ text: '5 of 7 days. 5 in a row. Praise it.', good: true })
    expect(habitLine({ id: 'a', body: 'Walk', done: [] }, '2026-12-25').text).toBe('Not done this week. Ask what makes it hard.')
    expect(habitLine({ id: 'a', body: 'Walk', done: ['2026-12-25'] }, '2026-12-25').good).toBe(false)
    expect(checkHabit(' ', 0)).toBe('Write the habit first.')
    expect(checkHabit('Walk', 3)).toBe('Three habits at most. Small steps work best.')
    expect(checkHabit('Walk', 2)).toBeNull()
  })
})
