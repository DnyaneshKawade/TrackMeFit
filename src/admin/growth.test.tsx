// @vitest-environment jsdom
// Spec T-042c2: the owners' Growth counts on the Feedback page.
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen, within } from '@testing-library/react'
import { Feedback } from './Feedback'
import { memoryAdmin } from './service'

afterEach(cleanup)

describe('owners Growth counts (T-042c2)', () => {
  it('2. shows each step after joining and each part people use, as counts and shares', async () => {
    const growth = { joined: 40, setUp: 36, loggedFood: 30, loggedWorkout: 12, loggedWeight: 20, reachedWeek2: 25, backWeek2: 10, people: 200, mealPlans: 50, photos: 8, coached: 20, friends: 4 }
    render(<Feedback service={memoryAdmin({ me: 'dk', level: 'owner', step: 'on', growth })} />)
    const steps = await screen.findByRole('table', { name: 'Steps after joining' })
    const row = (table: HTMLElement, name: string) => within(table).getByRole('row', { name: new RegExp(`^${name}`) }).textContent
    expect(row(steps, 'Finished setup')).toBe('Finished setup36 of 40 (90%)')
    expect(row(steps, 'Logged a workout')).toBe('Logged a workout12 of 40 (30%)')
    expect(row(steps, 'Came back in week 2')).toBe('Came back in week 210 of 25')
    const use = screen.getByRole('table', { name: 'Parts people use' })
    expect(row(use, 'Meal plans')).toBe('Meal plans50 of 200 (25%)')
    expect(row(use, 'Follow a friend')).toBe('Follow a friend4 of 200 (2%)')
  })
})
