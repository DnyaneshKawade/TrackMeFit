// @vitest-environment jsdom
// How hard and pump, asked right after a muscle's last set (spec T-175).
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
const HARD = 'Chest done: how hard?'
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
        { exerciseId: 'bench-press', sets: 1, repMin: 6, repMax: 10 },
        { exerciseId: 'incline-db-press', sets: 1, repMin: 8, repMax: 12 },
        { exerciseId: 'lat-pulldown', sets: 1, repMin: 8, repMax: 12 },
      ],
    },
  ],
}

const card = (name: string) => within(screen.getByRole('region', { name }))
async function logSet(name: string, n: number) {
  fireEvent.change(screen.getByLabelText(`${name} weight (kg)`), { target: { value: '20' } })
  fireEvent.change(screen.getByLabelText(`${name} reps`), { target: { value: '8' } })
  fireEvent.click(card(name).getByRole('button', { name: 'Log set' }))
  await card(name).findByText(`Set ${n}: 20 kg × 8`)
}
async function start() {
  const store = memoryWorkoutStore({ plans: [plan] })
  render(<Workouts store={store} today={TODAY} />)
  fireEvent.click(await screen.findByRole('button', { name: 'Start a workout' }))
  fireEvent.click(screen.getByRole('button', { name: /^Upper A/ }))
  await screen.findByRole('region', { name: 'Bench press (barbell)' })
  return store
}
async function chestDone() {
  await logSet('Bench press (barbell)', 1)
  expect(screen.queryByRole('group', { name: HARD })).toBeNull() // the incline press is still to do
  for (const b of screen.getAllByRole('button', { name: /Incline dumbbell press/ })) if (b.getAttribute('aria-expanded') === 'false') fireEvent.click(b)
  await logSet('Incline dumbbell press', 1)
  return within(card('Incline dumbbell press').getByRole('group', { name: HARD }))
}

describe('how hard at the last set (T-175)', () => {
  it('1. asks on the muscle’s last exercise once all its sets are done, and the end sheet starts filled in', async () => {
    const store = await start()
    const hard = await chestDone()
    fireEvent.click(hard.getByRole('button', { name: 'Just right' }))
    fireEvent.click(within(card('Incline dumbbell press').getByRole('group', { name: 'Chest done: pump?' })).getByRole('button', { name: 'Low' }))
    expect(card('Bench press (barbell)').queryByRole('group', { name: HARD })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Done' }))
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    const chest = within(screen.getByRole('group', { name: 'Chest' }))
    expect(chest.getByRole('button', { name: 'Just right' }).getAttribute('aria-pressed')).toBe('true')
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await screen.findByText('2 sets logged')
    expect(await store.feedbackSince(TODAY)).toEqual([{ muscle: 'chest', effort: 'right', pump: 'low', pain: false }])
  })

  it('2. answers given at the last set are kept when the end sheet is skipped', async () => {
    const store = await start()
    fireEvent.click((await chestDone()).getByRole('button', { name: 'Too hard' }))
    fireEvent.click(screen.getByRole('button', { name: 'Done' }))
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }))
    await screen.findByText('2 sets logged')
    expect(await store.feedbackSince(TODAY)).toEqual([{ muscle: 'chest', effort: 'hard', pain: false }])
  })
})
