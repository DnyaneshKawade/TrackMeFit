// @vitest-environment jsdom
// Past days keep the meal plan they had, and old plans can be used again (spec T-202).
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { FoodLog } from './FoodLog'
import { memoryLogStore } from './memoryStore'
import { createSearchIndex } from '../food/search'
import { localFinder } from '../food/finder'
import { buildMealPlan } from '../engine/mealPlan'
import { PROTEIN_PICKS, planFoodsFor } from '../profile/planFoods'
import { memoryMealPlanStore, savedOn, type SavedMealPlan } from '../profile/mealPlanStore'
import { excludedTags } from '../profile/dietRules'
import { memoryTargetStore } from '../targets/stores'
import type { DietTarget } from '../targets/types'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

const TODAY = '2026-12-21'
const target = (kcal: number): DietTarget => ({ id: `t${kcal}`, kcal, proteinG: 120, fatG: 60, carbG: Math.round((kcal - 480 - 540) / 4), startsOn: '2026-11-01', source: 'manual', setBy: 'me' })
const picks = PROTEIN_PICKS.filter((p) => ['paneer', 'dal'].includes(p.key)).flatMap((p) => p.foods)
const plan = (kcal: number) => buildMealPlan({ targets: target(kcal), weightKg: 70, base: [], picks, foods: planFoodsFor(excludedTags('veg')) })
// Local noon, so the saved day is the same on any clock.
const at = (date: string) => new Date(`${date}T12:00:00`).toISOString()
const OLD: SavedMealPlan = { id: 'old', plan: plan(1800), picks, createdAt: at('2026-12-01'), createdBy: 'me' }
const NEW: SavedMealPlan = { id: 'new', plan: plan(2400), picks, createdAt: at('2026-12-20'), createdBy: 'me' }
const kcal = (p: SavedMealPlan) => p.plan.totals.kcal.toLocaleString('en-IN')
const veg = { dietPref: 'veg' as const, foodRules: [], allergies: [], currentDiet: { counts: {} }, medical: {} }

const show = (rows: SavedMealPlan[]) => {
  const mealPlans = memoryMealPlanStore('me', rows)
  render(
    <FoodLog
      store={memoryLogStore()}
      loadFoods={() => Promise.resolve(localFinder(createSearchIndex([])))}
      today={TODAY}
      diet={veg}
      mealPlans={mealPlans}
      targets={memoryTargetStore('me', [target(2400)])}
      userId="me"
      latestWeight={() => Promise.resolve(70)}
    />,
  )
  return mealPlans
}
const back = (days: number) => {
  for (let i = 0; i < days; i++) fireEvent.click(screen.getByRole('button', { name: 'Previous day' }))
}
const planText = async () => (await screen.findByRole('region', { name: 'Your meal plan' })).textContent!

describe('meal plan history (T-202)', () => {
  it('1. a past day shows the plan saved on or before it; today shows the newest', async () => {
    show([OLD, NEW])
    expect(await planText()).toContain(`about ${kcal(NEW)} calories`)
    back(2) // 19 Dec: the old plan was in use.
    await waitFor(async () => expect(await planText()).toContain(`about ${kcal(OLD)} calories`))
    expect(screen.getByText('This was your plan on this day. You changed it later.')).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Change plan' })).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Next day' })) // 20 Dec, when the new plan was saved.
    await waitFor(async () => expect(await planText()).toContain(`about ${kcal(NEW)} calories`))
  })

  it('2. a day before any plan shows plain meals', async () => {
    show([NEW])
    await planText()
    back(2)
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Your meal plan' })).toBeNull())
  })

  it('3. Change plan lists past plans with their dates; Use this plan again loads one, and Save keeps it', async () => {
    const store = show([OLD, NEW])
    fireEvent.click(await screen.findByRole('button', { name: 'Change plan' }))
    fireEvent.click(await screen.findByRole('button', { name: 'See past plans' }))
    const past = await screen.findByRole('region', { name: 'Past meal plans' })
    const row = within(past).getByRole('listitem')
    expect(row.textContent).toContain('1 Dec 2026 to 20 Dec 2026')
    expect(row.textContent).toContain(`${kcal(OLD)} calories`)
    fireEvent.click(within(row).getByRole('button', { name: 'Use the plan from 1 Dec 2026 again' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))
    await waitFor(async () => expect((await store.latest())?.plan.totals.kcal).toBe(OLD.plan.totals.kcal))
    expect(savedOn(OLD.createdAt)).toBe('2026-12-01')
  })
})
