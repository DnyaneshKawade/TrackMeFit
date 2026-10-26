// @vitest-environment jsdom
// Change a logged set (spec T-173).
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { Workouts } from './Workouts'
import { memoryWorkoutStore } from './memoryStore'
import { exerciseById } from './exercises'
import type { Plan, WorkoutStore } from './types'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

const TODAY = '2026-10-12'
const BENCH = exerciseById.get('bench-press')!.name
const plan: Plan = { id: 'p1', name: 'PPL', hardWeeks: 4, blockStartedOn: '2026-10-05', days: [{ id: 'a', dayIndex: 0, name: 'Push', exercises: [{ exerciseId: 'bench-press', sets: 3, repMin: 6, repMax: 10 }] }] }

async function logOne(store: WorkoutStore) {
  render(<Workouts store={store} today={TODAY} />)
  fireEvent.click(await screen.findByRole('button', { name: 'Start a workout' }))
  fireEvent.click(await screen.findByRole('button', { name: /^Push/ }))
  const card = within(await screen.findByRole('region', { name: BENCH }))
  fireEvent.change(card.getByLabelText(`${BENCH} weight (kg)`), { target: { value: '60' } })
  fireEvent.change(card.getByLabelText(`${BENCH} reps`), { target: { value: '8' } })
  fireEvent.click(card.getByRole('button', { name: 'Log set' }))
  await card.findByText(/Set 1: 60 kg × 8/)
  fireEvent.click(card.getByRole('button', { name: `Change set 1 of ${BENCH}` }))
  return card
}

describe('change a logged set (T-173)', () => {
  it('1. saves new weight, reps and reps left in the same place', async () => {
    const store = memoryWorkoutStore({ plans: [plan] })
    const card = await logOne(store)
    fireEvent.change(card.getByLabelText(`Weight for set 1 of ${BENCH}`), { target: { value: '62.5' } })
    fireEvent.change(card.getByLabelText(`Reps for set 1 of ${BENCH}`), { target: { value: '7' } })
    fireEvent.change(card.getByLabelText(`Reps left for set 1 of ${BENCH}`), { target: { value: '2' } })
    fireEvent.click(card.getByRole('button', { name: 'Save' }))
    expect(await card.findByText(/Set 1: 62.5 kg × 7 · 2 reps left/)).toBeTruthy()
    const [saved] = await store.sessionsOn(TODAY)
    expect(saved.sets).toHaveLength(1)
    expect(saved.sets[0]).toMatchObject({ setIndex: 0, weightKg: 62.5, reps: 7, rir: 2 })
  })

  it('2. a change that does not save keeps the old set', async () => {
    const base = memoryWorkoutStore({ plans: [plan] })
    // The old set can't be removed, so the new copy is taken back out.
    let first = ''
    const store: WorkoutStore = {
      ...base,
      addSet: async (sessionId, set, id) => {
        const saved = await base.addSet(sessionId, set, id)
        first ||= saved.id
        return saved
      },
      removeSet: async (id) => (id === first ? Promise.reject(new Error('offline')) : base.removeSet(id)),
    }
    const card = await logOne(store)
    fireEvent.change(card.getByLabelText(`Reps for set 1 of ${BENCH}`), { target: { value: '9' } })
    fireEvent.click(card.getByRole('button', { name: 'Save' }))
    expect((await card.findByRole('alert')).textContent).toMatch(/Couldn’t change the set/)
    fireEvent.click(card.getByRole('button', { name: 'Cancel' }))
    expect(card.getByText(/Set 1: 60 kg × 8/)).toBeTruthy()
    const [saved] = await base.sessionsOn(TODAY)
    expect(saved.sets.map((s) => s.reps)).toEqual([8])
  })

  it('3. wrong values are not saved', async () => {
    const store = memoryWorkoutStore({ plans: [plan] })
    const card = await logOne(store)
    fireEvent.change(card.getByLabelText(`Reps for set 1 of ${BENCH}`), { target: { value: '' } })
    fireEvent.click(card.getByRole('button', { name: 'Save' }))
    expect((await card.findByRole('alert')).textContent).toBe('Enter weight and reps.')
    const [saved] = await store.sessionsOn(TODAY)
    expect(saved.sets[0].reps).toBe(8)
  })
})
