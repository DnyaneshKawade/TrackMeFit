// @vitest-environment jsdom
// Pen, copy and bin icons on each food of the meal plan day, and foods added
// by hand shown like plan foods (spec T-165).
import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { FoodLog } from './FoodLog'
import { memoryLogStore } from './memoryStore'
import { createSearchIndex } from '../food/search'
import { localFinder } from '../food/finder'
import { buildMealPlan } from '../engine/mealPlan'
import { PROTEIN_PICKS, planFoodsFor } from '../profile/planFoods'
import { memoryMealPlanStore } from '../profile/mealPlanStore'
import { excludedTags } from '../profile/dietRules'
import type { LogEntry, LogStore } from './types'

afterEach(() => {
  cleanup()
  localStorage.clear()
})

const DAY = '2026-10-14'
const EGG: LogEntry = { id: 'x1', loggedOn: DAY, meal: 'lunch', foodId: 'tmf:egg', foodName: 'Boiled egg', grams: 50, kcal: 70, proteinG: 6, carbG: 0, fatG: 5 }

async function setup(entries: LogEntry[] = []) {
  const picks = PROTEIN_PICKS.filter((p) => p.key === 'paneer').flatMap((p) => p.foods)
  const plan = buildMealPlan({ targets: { kcal: 2400, proteinG: 130, fatG: 67, carbG: 319 }, weightKg: 70, base: [], picks, foods: planFoodsFor(excludedTags('veg')) })
  const mealPlans = memoryMealPlanStore('me')
  await mealPlans.save(plan, picks)
  const store = memoryLogStore(entries)
  render(<FoodLog store={store} loadFoods={() => Promise.resolve(localFinder(createSearchIndex([])))} today={DAY} diet={{ dietPref: 'veg', foodRules: [], allergies: [] }} mealPlans={mealPlans} userId="me" />)
  await screen.findByRole('region', { name: 'Your meal plan' })
  const breakfast = plan.meals.find((m) => m.name === 'Breakfast')!
  return { store, item: breakfast.items[0], region: within(screen.getByRole('region', { name: 'Breakfast' })) }
}
const day = async (store: LogStore) => (await store.listDay(DAY)).map((e) => `${e.meal} ${e.foodName} ${e.grams}${e.planItem ? ' plan' : ''}`).sort()

describe('icons on the meal plan day (T-165)', () => {
  it('1. the pen on a planned food logs a new amount as eaten', async () => {
    const { store, item, region } = await setup()
    fireEvent.click(region.getAllByRole('button', { name: `Change ${item.name}` })[0])
    const half = Math.round(item.grams / 2)
    fireEvent.change(region.getByLabelText('Amount (g)'), { target: { value: String(half) } })
    fireEvent.click(region.getByRole('button', { name: 'Save' }))
    await waitFor(async () => expect(await day(store)).toEqual([`breakfast ${item.name} ${half} plan`]))
  })

  it('2. the copy icon adds the food to another meal, as an extra food', async () => {
    const { store, item, region } = await setup()
    fireEvent.click(region.getAllByRole('button', { name: `Copy ${item.name}` })[0])
    fireEvent.click(region.getByRole('button', { name: 'Copy to Dinner' }))
    await waitFor(async () => expect(await day(store)).toEqual([`dinner ${item.name} ${Math.round(item.grams)}`]))
  })

  it('3. the bin hides a planned food for today only, and there is no "Why this?"', async () => {
    const { item, region } = await setup()
    const before = region.getAllByRole('checkbox', { name: `Ate ${item.name}` }).length
    expect(screen.queryByRole('button', { name: /^Why / })).toBeNull()
    fireEvent.click(region.getAllByRole('button', { name: `Remove ${item.name}` })[0])
    await waitFor(() => expect(region.queryAllByRole('checkbox', { name: `Ate ${item.name}` })).toHaveLength(before - 1))
    expect(localStorage.getItem(`tmf.planSkip.${DAY}`)).toContain(item.foodId)
  })

  it('4. a food added by hand shows ticked, in italics, and unticking removes it', async () => {
    const { store } = await setup([EGG])
    const lunch = within(screen.getByRole('region', { name: 'Lunch' }))
    const box = (await lunch.findByRole('checkbox', { name: 'Ate Boiled egg' })) as HTMLInputElement
    expect(box.checked).toBe(true)
    expect(lunch.getByText('Boiled egg').closest('li')!.className).toContain('extra')
    expect(lunch.getByRole('button', { name: 'Copy Boiled egg' })).toBeTruthy()
    fireEvent.click(box)
    await waitFor(async () => expect(await day(store)).toEqual([]))
  })
})
