// @vitest-environment jsdom
// "You trained chest 3 days ago" when adding an exercise (spec T-176).
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { Workouts } from './Workouts'
import { memoryWorkoutStore } from './memoryStore'
import type { Session } from './types'

afterEach(cleanup)

const past: Session = {
  id: 's0',
  performedOn: '2026-10-09',
  planDayId: null,
  name: 'Push',
  sets: [{ id: 'a', exerciseId: 'bench-press', setIndex: 0, weightKg: 40, reps: 8, rir: 2 }],
}

describe('last trained hint (T-176)', () => {
  it('3. picking a muscle in the exercise list says when it was last trained', async () => {
    render(<Workouts store={memoryWorkoutStore({ sessions: [past] })} today="2026-10-12" />)
    fireEvent.click(await screen.findByRole('button', { name: 'Start a workout' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Empty workout' }))
    fireEvent.click(await screen.findByRole('button', { name: '+ Add exercise' }))
    const chips = within(screen.getByRole('group', { name: 'Show by muscle' }))
    fireEvent.click(chips.getByRole('button', { name: /^Chest/ }))
    expect(await screen.findByText('You trained chest 3 days ago. It should be rested.')).toBeTruthy()
    fireEvent.click(chips.getByRole('button', { name: /^Back/ }))
    expect(screen.getByText('You haven’t trained back in the last 14 days. It is well rested.')).toBeTruthy()
  })
})
