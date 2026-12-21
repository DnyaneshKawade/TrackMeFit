// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { blockCycleWeek } from './progression'
import { Workouts } from './Workouts'
import { memoryWorkoutStore } from './memoryStore'
import type { Plan, Session } from './types'

afterEach(cleanup)

// A 2-day plan with 4 hard weeks: 8 workouts, then the light week.
const plan: Plan = {
  id: 'p1',
  name: 'Upper Lower',
  hardWeeks: 4,
  blockStartedOn: '2026-11-01',
  days: [
    { id: 'u', dayIndex: 0, name: 'Upper', exercises: [{ exerciseId: 'bench-press', sets: 3, repMin: 6, repMax: 10 }] },
    { id: 'l', dayIndex: 1, name: 'Lower', exercises: [{ exerciseId: 'back-squat', sets: 3, repMin: 6, repMax: 10 }] },
  ],
}
const workouts = (n: number): Session[] =>
  Array.from({ length: n }, (_, i) => ({ id: `w${i}`, performedOn: `2026-11-${String(2 + i).padStart(2, '0')}`, planDayId: i % 2 ? 'l' : 'u', name: 'W', sets: [] }))

describe('the light week ends (T-197)', () => {
  it('1. after one light week of workouts, the next block starts at week 1', () => {
    expect(blockCycleWeek(4, 4)).toBe(4)
    expect(blockCycleWeek(5, 4)).toBe(5)
    expect(blockCycleWeek(6, 4)).toBe(1)
    expect(blockCycleWeek(7, 4)).toBe(2)
    expect(blockCycleWeek(11, 4)).toBe(1)
    expect(blockCycleWeek(0, 4)).toBe(0)
  })

  it('2. the plan shows the light week, then week 1 once its workouts are done', async () => {
    const light = memoryWorkoutStore({ plans: [plan], sessions: workouts(8) })
    const { unmount } = render(<Workouts store={light} today="2026-11-20" />)
    expect(await screen.findByText('Light week')).toBeTruthy()
    unmount()
    // Regular sets logged through the light week: it still ends.
    render(<Workouts store={memoryWorkoutStore({ plans: [plan], sessions: workouts(10) })} today="2026-11-20" />)
    expect(await screen.findByText('Week 1 of 4')).toBeTruthy()
  })

  it('3. skip the light week starts week 1 today', async () => {
    const store = memoryWorkoutStore({ plans: [plan], sessions: workouts(8) })
    render(<Workouts store={store} today="2026-11-20" />)
    fireEvent.click(await screen.findByRole('button', { name: 'Skip the light week for Upper Lower' }))
    expect(await screen.findByText('Week 1 of 4')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Skip the light week for Upper Lower' })).toBeNull()
    expect((await store.plans())[0].blockStartedOn).toBe('2026-11-20')
  })

  it('4. no skip button in a hard week', async () => {
    render(<Workouts store={memoryWorkoutStore({ plans: [plan], sessions: workouts(3) })} today="2026-11-20" />)
    expect(await screen.findByText('Week 2 of 4')).toBeTruthy()
    expect(screen.queryByText('Skip the light week')).toBeNull()
  })
})
