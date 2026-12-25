// @vitest-environment jsdom
// Spec T-141: kind streaks on the Food tab, and the switch to hide them.
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { FoodLog } from './FoodLog'
import { memoryLogStore } from './memoryStore'
import { createSearchIndex } from '../food/search'
import { localFinder } from '../food/finder'
import { Account } from '../account/Account'
import { EMPTY_REPORT, type DataStore } from '../account/data'
import { readWeekCount } from '../settings/weekCount'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

const TODAY = '2026-10-22'
const loadFoods = () => Promise.resolve(localFinder(createSearchIndex([])))
const at = (id: string, loggedOn: string) => ({ id, loggedOn, meal: 'lunch' as const, foodId: 'x', foodName: 'Roti', grams: 40, kcal: 120, proteinG: 4, carbG: 23, fatG: 1, createdAt: loggedOn })
const show = () =>
  render(
    <FoodLog
      store={memoryLogStore([at('a', '2026-10-19')])}
      loadFoods={loadFoods}
      today={TODAY}
      trainedDays={async () => ({ done: ['2026-10-20'], rested: ['2026-10-21'] })}
    />,
  )

describe('kind week count on the Food tab (T-141)', () => {
  it('5. workouts and planned rest days count, shown as dots with a kind line', async () => {
    show()
    expect((await screen.findByRole('status', { name: 'This week' })).textContent).toBe('3 of 7 days this week. Rest days count too.')
    expect(document.querySelectorAll('.week-dots .dot.done')).toHaveLength(2)
    expect(document.querySelectorAll('.week-dots .dot.rest')).toHaveLength(1)
  })

  it('6. the switch on the Me page hides it', async () => {
    const store = { requests: async () => [], report: async () => EMPTY_REPORT } as unknown as DataStore
    render(<Account store={store} />)
    fireEvent.click(screen.getByRole('button', { name: 'Settings' }))
    fireEvent.click(screen.getByRole('switch', { name: 'Days this week on the Food tab' }))
    expect(readWeekCount()).toBe('hide')
    cleanup()
    show()
    await screen.findByRole('region', { name: 'Breakfast' })
    expect(screen.queryByRole('status', { name: 'This week' })).toBeNull()
  })
})
