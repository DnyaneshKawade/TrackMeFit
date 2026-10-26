// @vitest-environment jsdom
// Drag foods up or down a meal in the meal plan (spec T-171).
import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import PlanEditor from './PlanEditor'
import { buildMealPlan, type MealPlan } from '../engine/mealPlan'
import { moveMealItem } from '../engine/mealPlanMove'
import { PROTEIN_PICKS, planFoodsFor } from '../profile/planFoods'
import { excludedTags } from '../profile/dietRules'

afterEach(cleanup)

const TARGETS = { kcal: 2400, proteinG: 130, fatG: 67, carbG: 319 }
const picks = PROTEIN_PICKS.filter((p) => ['paneer', 'dal'].includes(p.key)).flatMap((p) => p.foods)
const plan = buildMealPlan({ targets: TARGETS, weightKg: 70, base: [], picks, foods: planFoodsFor(excludedTags('veg')) })
const lunch = (p: MealPlan) => p.meals.find((m) => m.name === 'Lunch')!.items

describe('drag foods in the meal plan (T-171)', () => {
  it('4. moving a food keeps the new order and the same totals', () => {
    const items = lunch(plan)
    expect(items.length).toBeGreaterThan(1)
    const moved = moveMealItem(plan, 'Lunch', 0, items.length - 1)
    expect(lunch(moved).map((i) => i.foodId)).toEqual([...items.slice(1), items[0]].map((i) => i.foodId))
    expect(moved.totals).toEqual(plan.totals)
  })

  it('4. the editor saves the food in its new place', async () => {
    const onSave = vi.fn<(p: MealPlan, picks: string[]) => Promise<void>>(async () => {})
    const search = { index: null, recent: null, myFoods: [], prepare: () => {}, onCreate: async () => { throw new Error('no') }, onRemoveFood: async () => {} }
    render(
      <PlanEditor
        saved={{ id: 'm1', plan, picks, createdAt: '2026-10-01', createdBy: 'me' }}
        targets={TARGETS}
        excluded={excludedTags('veg')}
        blocked={false}
        counts={{}}
        loadWeight={async () => 70}
        search={search}
        onSave={onSave}
        onClose={() => {}}
      />,
    )
    const first = lunch(plan)[0]
    const meal = within(screen.getByRole('region', { name: 'Lunch' }))
    fireEvent.keyDown(meal.getByRole('button', { name: `Move ${first.name} in Lunch` }), { key: 'ArrowDown' })
    fireEvent.click(screen.getByRole('button', { name: 'Save plan' }))
    await vi.waitFor(() => expect(onSave).toHaveBeenCalled())
    const saved = lunch(onSave.mock.calls[0][0])
    expect(saved[1].foodId).toBe(first.foodId)
    expect(saved).toHaveLength(lunch(plan).length)
  })
})
