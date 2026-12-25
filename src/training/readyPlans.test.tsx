// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { ReadyPlans } from './ReadyPlans'
import { Workouts } from './Workouts'
import { memoryWorkoutStore } from './memoryStore'
import type { Plan } from './types'

afterEach(cleanup)

describe('Ready-made plans screen (T-135)', () => {
  it('shows all 16 plans with the best one first, marked with its reasons', () => {
    render(<ReadyPlans answers={{ trainingDays: 4, experience: 'intermediate', equipment: 'gym' }} onUse={() => {}} onClose={() => {}} />)
    const cards = screen.getAllByRole('heading', { level: 3 })
    expect(cards).toHaveLength(16)
    expect(cards[0].textContent).toBe('Strong and Fit')
    const first = screen.getByRole('listitem', { name: 'Strong and Fit' })
    expect(within(first).getByText('Best fit for you')).toBeTruthy()
    expect(within(first).getByText('It has 4 workouts a week, like your answer.')).toBeTruthy()
    expect(screen.getAllByText('Best fit for you')).toHaveLength(1)
  })

  it('"Use this plan" hands the plan to the editor', () => {
    const onUse = vi.fn<(p: Plan) => void>()
    render(<ReadyPlans age={66} onUse={onUse} onClose={() => {}} />)
    expect(screen.getAllByRole('heading', { level: 3 })[0].textContent).toBe('Fit for Life (60 and above)')
    fireEvent.click(screen.getByRole('button', { name: 'Use Big Arms' }))
    const plan = onUse.mock.calls[0][0]
    expect(plan.name).toBe('Big Arms')
    expect(plan.days.map((d) => d.name)).toEqual(['Upper A', 'Legs A', 'Arms', 'Upper B', 'Legs B'])
    expect(plan.priorities).toEqual({ biceps: 'more', triceps: 'more' })
    expect(plan.id).toBeUndefined()
  })

  it('opens from the Training tab and saves like any plan', async () => {
    const store = memoryWorkoutStore()
    render(<Workouts store={store} today="2026-10-24" answers={{ trainingDays: 3, experience: 'beginner', equipment: 'home' }} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Ready-made plans' }))
    expect(screen.getAllByRole('heading', { level: 3 })[0].textContent).toBe('Home Strong')
    fireEvent.click(screen.getByRole('button', { name: 'Use Home Strong' }))
    expect((screen.getByLabelText('Plan name') as HTMLInputElement).value).toBe('Home Strong')
    expect(await store.plans()).toEqual([])
    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))
    await waitFor(async () => expect((await store.plans()).map((p) => p.name)).toEqual(['Home Strong']))
    expect((await store.plans())[0].days[0].exercises[0]).toMatchObject({ exerciseId: 'goblet-squat', sets: 3, repMin: 8, repMax: 12 })
  })
})
