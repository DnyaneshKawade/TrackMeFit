// @vitest-environment jsdom
// 60-and-over defaults and the high-reps note (spec T-082l).
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { PlanEditor } from './PlanEditor'
import { Workouts } from './Workouts'
import { memoryWorkoutStore } from './memoryStore'
import type { Plan } from './types'

afterEach(cleanup)

const plan: Plan = {
  id: 'p1',
  name: 'Full body',
  hardWeeks: 4,
  blockStartedOn: '2026-10-01',
  days: [{ id: 'd1', dayIndex: 0, name: 'Day A', exercises: [{ exerciseId: 'back-squat', sets: 3, repMin: 8, repMax: 12 }] }],
}

describe('60 and over (T-082l)', () => {
  it('5. a 64-year-old sees 2 reps left on squats in the last hard week', async () => {
    // Three workouts of a one-day plan done, so this is week 4 of 4.
    const done = ['2026-10-01', '2026-10-03', '2026-10-05'].map((on, k) => ({ id: `s${k}`, performedOn: on, planDayId: 'd1', name: 'Day A', sets: [] }))
    const store = memoryWorkoutStore({ plans: [plan], sessions: done })
    render(<Workouts store={store} today="2026-10-12" answers={{ trainingDays: 3, experience: 'intermediate', equipment: 'gym', birthDate: '1962-01-15' }} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Start a workout' }))
    fireEvent.click(screen.getByRole('button', { name: /^Day A/ }))
    const card = within(await screen.findByRole('region', { name: 'Back squat' }))
    expect(card.getByText('Stop each set about 2 reps short of failure.')).toBeTruthy()
  })

  it('6. the plan editor notes when reps go above 30', () => {
    render(<PlanEditor initial={plan} onSave={async () => {}} onClose={() => {}} />)
    expect(screen.queryByText('Above 30 reps, sets take long and add little.')).toBeNull()
    fireEvent.change(screen.getByLabelText('Back squat highest reps'), { target: { value: '40' } })
    expect(screen.getByText('Above 30 reps, sets take long and add little.')).toBeTruthy()
  })
})
