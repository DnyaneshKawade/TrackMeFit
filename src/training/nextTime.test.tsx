// @vitest-environment jsdom
// Set changes right after a workout (spec T-177).
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { Workouts } from './Workouts'
import { memoryWorkoutStore } from './memoryStore'
import type { Plan, RuleEvent, Session } from './types'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

const TODAY = '2026-10-12'
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }))
const plan: Plan = {
  id: 'p1',
  name: 'Upper',
  hardWeeks: 4,
  blockStartedOn: '2026-10-05',
  days: [{ id: 'd1', dayIndex: 0, name: 'Upper A', exercises: [{ exerciseId: 'bench-press', sets: 3, repMin: 6, repMax: 10 }, { exerciseId: 'lat-pulldown', sets: 3, repMin: 8, repMax: 12 }] }],
}
const lastTime: Session = {
  id: 's0',
  performedOn: '2026-10-05',
  planDayId: 'd1',
  name: 'Upper A',
  sets: [0, 1, 2].map((i) => ({ id: `s0-${i}`, exerciseId: 'bench-press', setIndex: i, weightKg: 60, reps: 8, rir: null })),
}

/** Logs one bench set at this weight and answers the questions after it. */
async function workout(weight: string, ruleEvents: (RuleEvent & { sessionId: string })[] = []) {
  const store = memoryWorkoutStore({ plans: [plan], sessions: [lastTime], ruleEvents })
  render(<Workouts store={store} today={TODAY} />)
  fireEvent.click(await screen.findByRole('button', { name: 'Start a workout' }))
  click(/^Upper A/)
  fireEvent.change(await screen.findByLabelText('Bench press (barbell) weight (kg)'), { target: { value: weight } })
  fireEvent.change(screen.getByLabelText('Bench press (barbell) reps'), { target: { value: '8' } })
  fireEvent.click(within(screen.getByRole('region', { name: 'Bench press (barbell)' })).getByRole('button', { name: 'Log set' }))
  await screen.findByText(`Set 1: ${weight} kg × 8`)
  click('Done')
  click('Next')
  fireEvent.click(within(screen.getByRole('group', { name: 'Chest' })).getByRole('button', { name: 'Just right' }))
  click('Save')
  return store
}

describe('changes right after a workout (T-177)', () => {
  it('1. shows the change with its reason and saves it only on Apply', async () => {
    const store = await workout('62.5')
    const region = within(await screen.findByRole('region', { name: 'Changes for next time' }))
    expect(await region.findByText('Chest: 3 → 4 sets a week')).toBeTruthy()
    expect(region.getByText('You’re getting stronger! So one more set.')).toBeTruthy()
    expect(region.queryByText(/Back/)).toBeNull() // back was not trained
    expect((await store.plans())[0].days[0].exercises[0].sets).toBe(3)
    click('Apply these changes')
    await screen.findByText('Today’s training')
    expect((await store.plans())[0].days[0].exercises[0].sets).toBe(4)
  })

  it('2. Keep my plan leaves the sets alone', async () => {
    const store = await workout('62.5')
    fireEvent.click(await screen.findByRole('button', { name: 'Keep my plan as it is' }))
    await screen.findByText('Today’s training')
    expect((await store.plans())[0].days[0].exercises[0].sets).toBe(3)
  })

  it('3. no change means no extra screen', async () => {
    await workout('60')
    await screen.findByText('Today’s training')
    expect(screen.queryByRole('region', { name: 'Changes for next time' })).toBeNull()
  })

  it('4. saves which rule decided, with whether it was applied (T-178)', async () => {
    const applied: (RuleEvent & { sessionId: string })[] = []
    await workout('62.5', applied)
    fireEvent.click(await screen.findByRole('button', { name: 'Apply these changes' }))
    await screen.findByText('Today’s training')
    expect(applied).toEqual([{ sessionId: expect.any(String), muscle: 'chest', rule: 'noSoreAnswer', setsBefore: 3, change: 1, performance: 'up', applied: true }])
    cleanup()
    localStorage.clear()

    const kept: (RuleEvent & { sessionId: string })[] = []
    await workout('62.5', kept)
    fireEvent.click(await screen.findByRole('button', { name: 'Keep my plan as it is' }))
    await screen.findByText('Today’s training')
    expect(kept).toMatchObject([{ rule: 'noSoreAnswer', change: 1, applied: false }])
    cleanup()
    localStorage.clear()

    // Nothing to change: the rule that held sets is still saved.
    const held: (RuleEvent & { sessionId: string })[] = []
    await workout('60', held)
    await screen.findByText('Today’s training')
    await waitFor(() => expect(held).toMatchObject([{ rule: 'noSoreAnswer', change: 0, performance: 'same', applied: true }]))
  })
})
