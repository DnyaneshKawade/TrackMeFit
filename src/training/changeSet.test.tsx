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

const box = (card: ReturnType<typeof within>, what: string) => card.getByLabelText(`${BENCH} ${what}`) as HTMLInputElement

describe('change a logged set (T-173)', () => {
  it('1. ✎ fills the boxes, and Save change keeps the set in its place', async () => {
    const store = memoryWorkoutStore({ plans: [plan] })
    const card = await logOne(store)
    expect(card.getByRole('status').textContent).toMatch(/Changing set 1/)
    expect(box(card, 'weight (kg)').value).toBe('60')
    expect(box(card, 'reps').value).toBe('8')
    fireEvent.change(box(card, 'weight (kg)'), { target: { value: '62.5' } })
    fireEvent.change(box(card, 'reps'), { target: { value: '7' } })
    fireEvent.change(box(card, 'reps left'), { target: { value: '2' } })
    fireEvent.click(card.getByRole('button', { name: 'Save change' }))
    expect(await card.findByText(/Set 1: 62.5 kg × 7 · 2 reps left/)).toBeTruthy()
    expect(card.getByRole('button', { name: 'Log set' })).toBeTruthy()
    const [saved] = await store.sessionsOn(TODAY)
    expect(saved.sets).toHaveLength(1)
    expect(saved.sets[0]).toMatchObject({ setIndex: 0, weightKg: 62.5, reps: 7, rir: 2 })
  })

  it('1. a change can add a tag like warm-up, or myo-reps with mini-sets', async () => {
    const store = memoryWorkoutStore({ plans: [plan] })
    const card = await logOne(store)
    fireEvent.click(card.getByRole('button', { name: 'Myo-reps' }))
    fireEvent.change(card.getByLabelText(`${BENCH} mini-set reps`), { target: { value: '4 3' } })
    fireEvent.click(card.getByRole('button', { name: 'Save change' }))
    expect(await card.findByText(/Set 1: 60 kg × 15 · myo-reps/)).toBeTruthy()
    // Opening it again shows the start set and mini-sets apart.
    fireEvent.click(card.getByRole('button', { name: `Change set 1 of ${BENCH}` }))
    expect(box(card, 'reps').value).toBe('8')
    expect(box(card, 'mini-set reps').value).toBe('4 3')
    fireEvent.click(card.getByRole('button', { name: 'Myo-reps' }))
    fireEvent.click(card.getByRole('button', { name: 'Warm-up' }))
    fireEvent.click(card.getByRole('button', { name: 'Save change' }))
    expect(await card.findByText(/Set 1: 60 kg × 8 · warm-up/)).toBeTruthy()
    const [saved] = await store.sessionsOn(TODAY)
    expect(saved.sets[0]).toMatchObject({ reps: 8, tag: 'warmup' })
    expect(saved.sets[0].miniReps).toBeUndefined()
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
    fireEvent.change(box(card, 'reps'), { target: { value: '9' } })
    fireEvent.click(card.getByRole('button', { name: 'Save change' }))
    expect((await card.findByRole('alert')).textContent).toMatch(/Couldn’t change the set/)
    fireEvent.click(card.getByRole('button', { name: 'Cancel' }))
    expect(card.getByText(/Set 1: 60 kg × 8/)).toBeTruthy()
    expect(card.getByRole('button', { name: 'Log set' })).toBeTruthy()
    const [saved] = await base.sessionsOn(TODAY)
    expect(saved.sets.map((s) => s.reps)).toEqual([8])
  })

  it('3. wrong values are not saved', async () => {
    const store = memoryWorkoutStore({ plans: [plan] })
    const card = await logOne(store)
    fireEvent.change(box(card, 'reps'), { target: { value: '' } })
    fireEvent.click(card.getByRole('button', { name: 'Save change' }))
    expect((await card.findByRole('alert')).textContent).toBe('Enter weight and reps.')
    const [saved] = await store.sessionsOn(TODAY)
    expect(saved.sets[0].reps).toBe(8)
  })
})
