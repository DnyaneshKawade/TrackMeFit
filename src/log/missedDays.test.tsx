// @vitest-environment jsdom
// Spec T-203: catch up on plan days not logged.
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { FoodLog } from './FoodLog'
import { memoryLogStore } from './memoryStore'
import { createSearchIndex } from '../food/search'
import { localFinder } from '../food/finder'
import { buildMealPlan } from '../engine/mealPlan'
import { PROTEIN_PICKS, planFoodsFor } from '../profile/planFoods'
import { memoryMealPlanStore } from '../profile/mealPlanStore'
import { excludedTags } from '../profile/dietRules'
import { missedDays, missedText } from './missedDays'
import type { LogEntry } from './types'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

// 14 Oct 2026 is a Wednesday.
const TODAY = '2026-10-14'
const entry = (loggedOn: string): LogEntry => ({ id: loggedOn, loggedOn, meal: 'lunch', foodId: 'x', foodName: 'Dal', grams: 100, kcal: 120, proteinG: 7, carbG: 18, fatG: 2 })

async function setup(entries: LogEntry[], savedOn = '2026-10-01T09:00:00') {
  const picks = PROTEIN_PICKS.filter((p) => p.key === 'paneer').flatMap((p) => p.foods)
  const plan = buildMealPlan({ targets: { kcal: 2200, proteinG: 110, fatG: 60, carbG: 300 }, weightKg: 70, base: [], picks, foods: planFoodsFor(excludedTags('veg')) })
  const mealPlans = memoryMealPlanStore('me', [{ id: '1', plan, picks, createdAt: new Date(savedOn).toISOString(), createdBy: 'me' }])
  render(<FoodLog store={memoryLogStore(entries)} loadFoods={() => Promise.resolve(localFinder(createSearchIndex([])))} today={TODAY} mealPlans={mealPlans} userId="me" />)
  await screen.findByRole('region', { name: 'Your meal plan' })
}

describe('missed plan days (T-203)', () => {
  it('1. finds up to 3 days before today with nothing logged, from the plan start', () => {
    expect(missedDays(TODAY, '2026-10-01', new Set(['2026-10-12']))).toEqual(['2026-10-11', '2026-10-13'])
    expect(missedDays(TODAY, '2026-10-13', new Set())).toEqual(['2026-10-13'])
    expect(missedDays(TODAY, '2026-10-01', new Set(['2026-10-11', '2026-10-12', '2026-10-13']))).toEqual([])
  })

  it('2. names the days in plain words', () => {
    expect(missedText(['2026-10-11', '2026-10-13'])).toBe('You didn\u2019t log Sunday and Tuesday. Ate the plan? Open the day and tap \u201cAte the whole plan\u201d.')
  })

  it('3. the Food tab offers to open each missed day', async () => {
    await setup([entry('2026-10-12')])
    const card = await screen.findByRole('status', { name: 'Days not logged' })
    expect(card.textContent).toContain('You didn\u2019t log Sunday and Tuesday.')
    fireEvent.click(within(card).getByRole('button', { name: 'Open Tuesday' }))
    expect(await screen.findByRole('heading', { name: 'Yesterday' })).toBeTruthy()
    expect(screen.queryByRole('status', { name: 'Days not logged' })).toBeNull()
  })

  it('4. "Not now" hides it for the day', async () => {
    await setup([])
    const card = await screen.findByRole('status', { name: 'Days not logged' })
    fireEvent.click(within(card).getByRole('button', { name: 'Not now' }))
    expect(screen.queryByRole('status', { name: 'Days not logged' })).toBeNull()
    expect(localStorage.getItem('tmf.missedHidden')).toBe(TODAY)
  })

  it('5. no card for days before the plan was made', async () => {
    await setup([], '2026-10-14T08:00:00')
    expect(screen.queryByRole('status', { name: 'Days not logged' })).toBeNull()
  })
})
