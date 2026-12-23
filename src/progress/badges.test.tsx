// @vitest-environment jsdom
// Spec T-217: the badge shelf.
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { Progress } from './Progress'
import { memoryProgressStore } from './stores'
import { memoryLogStore } from '../log/memoryStore'
import { memoryChallengeStore } from '../challenges/store'

beforeEach(() => localStorage.clear())
afterEach(cleanup)

const TODAY = '2026-12-27'
const shelf = async (props: Partial<Parameters<typeof Progress>[0]> = {}) => {
  render(<Progress store={memoryProgressStore()} goal="lose" today={TODAY} userId="asha" {...props} />)
  return screen.findByRole('region', { name: 'Badges' })
}

describe('badge shelf (T-217)', () => {
  it('8. a new person sees every badge locked, and a tap says how to earn it', async () => {
    const box = await shelf()
    expect(within(box).getByText('0 of 12')).toBeTruthy()
    fireEvent.click(within(box).getByRole('button', { name: 'First meal, not yet' }))
    expect(within(box).getByRole('status').textContent).toBe('Not yet. Log your first meal.')
  })

  it('9. earned badges come first, from food, workouts and a won challenge', async () => {
    const log = memoryLogStore()
    for (const d of ['21', '22', '23', '24', '25', '26', '27'])
      await log.add({ loggedOn: `2026-12-${d}`, meal: 'lunch', foodId: 'x', foodName: 'Dal', grams: 100, kcal: 120, proteinG: 7, carbG: 18, fatG: 2 })
    const challenges = memoryChallengeStore([{ challengeId: 'food-7', startedOn: '2026-12-21', endsOn: '2026-12-27', target: 7, done: 7, state: 'won' }])
    const box = await shelf({ log, workoutCount: async () => 11, challenges })
    await waitFor(() => expect(within(box).getByText('5 of 12')).toBeTruthy())
    const names = within(box).getAllByRole('button').slice(0, 6).map((b) => b.getAttribute('aria-label'))
    expect(names).toEqual(['First meal, earned', 'Full week, earned', 'First workout, earned', '10 workouts, earned', 'Challenge won, earned', '25 workouts, not yet'])
    fireEvent.click(within(box).getByRole('button', { name: 'Full week, earned' }))
    expect(within(box).getByRole('status').textContent).toBe('“Full week” earned. Well done!')
  })

  it('10. a badge stays once earned, even when the data behind it is gone', async () => {
    await shelf({ workoutCount: async () => 1 })
    await waitFor(() => expect(screen.getByText('1 of 12')).toBeTruthy())
    cleanup()
    const box = await shelf({ workoutCount: async () => 0 })
    expect(within(box).getByRole('button', { name: 'First workout, earned' })).toBeTruthy()
  })

  it('11. badges are kept per person', async () => {
    await shelf({ workoutCount: async () => 1 })
    await waitFor(() => expect(screen.getByText('1 of 12')).toBeTruthy())
    cleanup()
    const box = await shelf({ userId: 'ravi' })
    expect(within(box).getByText('0 of 12')).toBeTruthy()
  })
})
