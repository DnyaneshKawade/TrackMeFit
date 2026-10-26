// @vitest-environment jsdom
// Been sick? and fresh exercises in the block screen (spec T-046a).
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { Workouts } from './Workouts'
import { memoryWorkoutStore } from './memoryStore'
import type { Plan, Session } from './types'

afterEach(cleanup)

const TODAY = '2026-10-30'
const plan: Plan = {
  id: 'p1',
  name: 'Upper',
  hardWeeks: 4,
  blockStartedOn: '2026-10-01',
  days: [{ id: 'd1', dayIndex: 0, name: 'Upper A', exercises: [{ exerciseId: 'bench-press', sets: 3, repMin: 6, repMax: 10 }, { exerciseId: 'lat-pulldown', sets: 3, repMin: 8, repMax: 12 }, { exerciseId: 'shrug', sets: 3, repMin: 10, repMax: 15 }] }],
}
// Bench went up all block; the pulldown stayed the same.
const sessions: Session[] = ['2026-10-02', '2026-10-09', '2026-10-16', '2026-10-23'].map((d, i) => ({
  id: `s${i}`,
  performedOn: d,
  planDayId: 'd1',
  name: 'Upper A',
  sets: [
    { id: `b${i}`, exerciseId: 'bench-press', setIndex: 1, weightKg: 60 + i * 5, reps: 8, rir: 2 },
    { id: `l${i}`, exerciseId: 'lat-pulldown', setIndex: 1, weightKg: 50, reps: 10, rir: 2 },
  ],
}))

const openBlock = async () => fireEvent.click(await screen.findByRole('button', { name: 'Block for Upper' }))

describe('block screen extras (T-046a)', () => {
  it('ticks the exercise with no gains to swap, with its reason', async () => {
    render(<Workouts store={memoryWorkoutStore({ plans: [plan], sessions })} today={TODAY} />)
    await openBlock()
    expect(await screen.findByText('No gains on Lat pulldown this block. A new exercise can help you grow again.')).toBeTruthy()
    const boxes = screen.getAllByRole('checkbox') as HTMLInputElement[]
    const ticked = boxes.filter((b) => b.checked).map((b) => b.parentElement!.textContent)
    expect(ticked).toHaveLength(1)
    expect(ticked[0]).toMatch(/Swap Lat pulldown for/)
  })

  it('gives sick advice and offers the light week', async () => {
    const store = memoryWorkoutStore({ plans: [plan] })
    render(<Workouts store={store} today={TODAY} />)
    await openBlock()
    fireEvent.click(await screen.findByRole('button', { name: 'I was sick' }))
    fireEvent.click(screen.getByRole('button', { name: 'Yes' }))
    fireEvent.click(screen.getByRole('button', { name: 'Fever, cough, stomach or aches' }))
    expect(screen.getByLabelText('Sick advice').textContent).toMatch(/^Rest for now/)
    fireEvent.click(screen.getByRole('button', { name: 'No, I’m well' }))
    fireEvent.change(screen.getByLabelText('Days of training missed'), { target: { value: '5' } })
    expect(screen.getByLabelText('Sick advice').textContent).toMatch(/Take a light week now/)
    const lightButtons = screen.getAllByRole('button', { name: 'Light week now' })
    fireEvent.click(lightButtons[0])
    await screen.findByRole('button', { name: 'Block for Upper' })
    expect((await store.plans())[0].blockStartedOn).toBe('2026-11-06')
  })
})
