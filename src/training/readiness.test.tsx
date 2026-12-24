// @vitest-environment jsdom
// "How do you feel today?" before a workout (spec T-082m).
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { Workouts } from './Workouts'
import { memoryWorkoutStore } from './memoryStore'
import type { Plan } from './types'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

const TODAY = '2026-10-12'
const ASK = 'How do you feel today?'
const plan: Plan = {
  id: 'p1',
  name: 'Upper',
  hardWeeks: 4,
  blockStartedOn: '2026-10-05',
  days: [
    {
      id: 'd1',
      dayIndex: 0,
      name: 'Upper A',
      exercises: [
        { exerciseId: 'bench-press', sets: 3, repMin: 6, repMax: 10 },
        { exerciseId: 'lat-pulldown', sets: 1, repMin: 8, repMax: 12 },
      ],
    },
  ],
}

async function start() {
  const store = memoryWorkoutStore({ plans: [plan] })
  render(<Workouts store={store} today={TODAY} />)
  fireEvent.click(await screen.findByRole('button', { name: 'Start a workout' }))
  fireEvent.click(screen.getByRole('button', { name: /^Upper A/ }))
  return store
}
const card = (name: string) => within(screen.getByRole('region', { name }))

describe('readiness (T-082m)', () => {
  it('3. tired takes one set off each exercise today, never below one, and can be changed', async () => {
    await start()
    fireEvent.click(within(await screen.findByRole('group', { name: ASK })).getByRole('button', { name: 'Tired' }))
    expect(screen.queryByRole('group', { name: ASK })).toBeNull()
    expect(screen.getByText(/Tired today, so one set less on each exercise/)).toBeTruthy()
    expect(card('Bench press (barbell)').getByText(/^2 × 6–10/)).toBeTruthy()
    expect(card('Lat pulldown').getByText(/^1 × 8–12/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Change' }))
    expect(screen.getByRole('group', { name: ASK })).toBeTruthy()
    expect(card('Bench press (barbell)').getByText(/^3 × 6–10/)).toBeTruthy()
  })

  it('4. good keeps the plan', async () => {
    await start()
    fireEvent.click(within(await screen.findByRole('group', { name: ASK })).getByRole('button', { name: 'Good' }))
    expect(screen.getByText(/Good to go. Train as planned./)).toBeTruthy()
    expect(card('Bench press (barbell)').getByText(/^3 × 6–10/)).toBeTruthy()
  })

  it('5. it is not asked once a set is logged', async () => {
    await start()
    await screen.findByRole('group', { name: ASK })
    fireEvent.change(screen.getByLabelText('Bench press (barbell) weight (kg)'), { target: { value: '40' } })
    fireEvent.change(screen.getByLabelText('Bench press (barbell) reps'), { target: { value: '8' } })
    fireEvent.click(card('Bench press (barbell)').getByRole('button', { name: 'Log set' }))
    await screen.findByText('Set 1: 40 kg × 8')
    expect(screen.queryByRole('group', { name: ASK })).toBeNull()
  })

  it('6. only 30 minutes keeps 2 sets of each main exercise, and can be undone (T-231)', async () => {
    await start()
    fireEvent.click(await screen.findByRole('button', { name: 'Only 30 minutes today' }))
    expect(screen.getByText(/Only 30 minutes: main exercises first, 2 hard sets each./)).toBeTruthy()
    expect(card('Bench press (barbell)').getByText(/^2 × 6–10/)).toBeTruthy()
    expect(card('Lat pulldown').getByText(/^1 × 8–12/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Full workout' }))
    expect(card('Bench press (barbell)').getByText(/^3 × 6–10/)).toBeTruthy()
  })
})
