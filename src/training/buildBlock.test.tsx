// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { Workouts } from './Workouts'
import { memoryWorkoutStore } from './memoryStore'

afterEach(cleanup)

describe('Build my own block screen (T-136)', () => {
  it('picks days, Grow or Keep and a focus muscle, then saves the plan with them', async () => {
    const store = memoryWorkoutStore()
    render(<Workouts store={store} today="2026-10-24" answers={{ trainingDays: 3, experience: 'intermediate', equipment: 'gym' }} />)
    fireEvent.click(await screen.findByRole('button', { name: 'Build my own block' }))
    const sheet = screen.getByRole('region', { name: 'Build my own block' })
    fireEvent.click(within(within(sheet).getByRole('group', { name: 'Workouts a week' })).getByRole('button', { name: '4' }))
    fireEvent.click(within(within(sheet).getByRole('group', { name: 'Focus muscle' })).getByRole('button', { name: 'Back' }))
    expect(within(sheet).queryByRole('group', { name: 'Back' })).toBeNull()
    fireEvent.click(within(within(sheet).getByRole('group', { name: 'Calves' })).getByRole('button', { name: 'Keep' }))
    expect(within(sheet).getByText('Back is your focus. It gets an extra exercise and more sets.')).toBeTruthy()
    expect(within(sheet).getByText('On Keep: Calves. They get fewer sets, enough to hold the muscle.')).toBeTruthy()
    fireEvent.click(within(sheet).getByRole('button', { name: 'Use this plan' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))
    await waitFor(async () => expect(await store.plans()).toHaveLength(1))
    const saved = (await store.plans())[0]
    expect(saved.days).toHaveLength(4)
    expect(saved.priorities).toEqual({ back: 'more', calves: 'keep' })
  })

  it('"Suggest a plan" does not ask about muscles', async () => {
    render(<Workouts store={memoryWorkoutStore()} today="2026-10-24" />)
    fireEvent.click(await screen.findByRole('button', { name: 'Suggest a plan' }))
    expect(screen.getByRole('region', { name: 'Suggested plan' })).toBeTruthy()
    expect(screen.queryByRole('group', { name: 'Focus muscle' })).toBeNull()
  })
})
