// Moving a food up or down its meal (spec T-171). Kept apart from the meal
// plan engine so only the plan editor loads it. Pure, no I/O.

import type { MealName, MealPlan } from './mealPlan'
import { moveItem } from './reorder'

/** A food moved up or down its meal; amounts and totals stay the same. */
export function moveMealItem(plan: MealPlan, meal: MealName, from: number, to: number): MealPlan {
  return { ...plan, meals: plan.meals.map((m) => (m.name === meal ? { ...m, items: moveItem(m.items, from, to) } : m)) }
}
