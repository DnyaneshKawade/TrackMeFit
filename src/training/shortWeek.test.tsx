// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { shortWeek } from './progression'
import { Workouts } from './Workouts'
import { memoryWorkoutStore } from './memoryStore'
import type { Plan, Session } from './types'

beforeEach(() => localStorage.clear())
afterEach(cleanup)

// A 4-day plan with 4 hard weeks, started on 1 Dec.
const plan: Plan = {
  id: 'p1',
  name: 'Four Day',
  hardWeeks: 4,
  blockStartedOn: '2026-12-01',
  days: ['a', 'b', 'c', 'd'].map((id, i) => ({ id, dayIndex: i, name: `Day ${id}`, exercises: [{ exerciseId: 'bench-press', sets: 3, repMin: 6, repMax: 10 }] })),
}
const at = (dates: string[]): Session[] => dates.map((d, i) => ({ id: `w${i}`, performedOn: d, planDayId: plan.days[i % 4].id!, name: 'W', sets: [] }))
const base = { startedOn: '2026-12-01', today: '2026-12-21', daysPerWeek: 4, week: 2, hardWeeks: 4 }

describe('a short week can count as the light week (T-198)', () => {
  it('1. a week with no workouts asks if it was the light week', () => {
    const s = shortWeek({ ...base, dates: ['2026-12-02', '2026-12-03', '2026-12-10'] })
    expect(s?.done).toBe(0)
    expect(s?.why).toBe('You had a week off. Rest like that can count as your light week.')
  })

  it('2. half the plan or fewer in the last 7 days asks too; more does not', () => {
    expect(shortWeek({ ...base, dates: ['2026-12-02', '2026-12-15', '2026-12-18'] })?.why).toBe('You did 2 of 4 workouts in the last 7 days. That can count as your light week.')
    expect(shortWeek({ ...base, dates: ['2026-12-02', '2026-12-15', '2026-12-16', '2026-12-18'] })).toBeNull()
  })

  it('3. no question in the light week, in a new block, or before any workout', () => {
    expect(shortWeek({ ...base, dates: ['2026-12-02'], week: 5 })).toBeNull()
    expect(shortWeek({ ...base, dates: ['2026-12-16'], startedOn: '2026-12-16' })).toBeNull()
    expect(shortWeek({ ...base, dates: [] })).toBeNull()
  })

  it('4. Yes starts week 1 today', async () => {
    const store = memoryWorkoutStore({ plans: [plan], sessions: at(['2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-16']) })
    render(<Workouts store={store} today="2026-12-21" />)
    expect(await screen.findByText('Week 2 of 4')).toBeTruthy()
    fireEvent.click(await screen.findByRole('button', { name: 'Yes, start week 1' }))
    expect(await screen.findByText('Week 1 of 4')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Yes, start week 1' })).toBeNull()
    expect((await store.plans())[0].blockStartedOn).toBe('2026-12-21')
  })

  it('5. No keeps the week and does not ask again for 7 days', async () => {
    const store = memoryWorkoutStore({ plans: [plan], sessions: at(['2026-12-02', '2026-12-16']) })
    const { unmount } = render(<Workouts store={store} today="2026-12-21" />)
    fireEvent.click(await screen.findByRole('button', { name: 'No, keep my week' }))
    expect(screen.queryByRole('button', { name: 'Yes, start week 1' })).toBeNull()
    expect(screen.getByText('Week 1 of 4')).toBeTruthy()
    unmount()
    const again = render(<Workouts store={store} today="2026-12-27" />)
    expect(await screen.findByText('Week 1 of 4')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Yes, start week 1' })).toBeNull()
    again.unmount()
    render(<Workouts store={store} today="2026-12-29" />)
    expect(await screen.findByRole('button', { name: 'Yes, start week 1' })).toBeTruthy()
  })
})
