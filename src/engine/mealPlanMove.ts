// Moving a food up or down its meal (spec T-171). Kept apart from the meal
// plan engine so only the plan editor loads it. Pure, no I/O.

import type { MealName, MealPlan } from './mealPlan'

/** A food moved up or down its meal; amounts and totals stay the same. */
export function moveMealItem(plan: MealPlan, meal: MealName, from: number, to: number): MealPlan {
  return {
    ...plan,
    meals: plan.meals.map((m) => {
      if (m.name !== meal || from === to || from < 0 || to < 0 || from >= m.items.length || to >= m.items.length) return m
      const items = [...m.items]
      items.splice(to, 0, ...items.splice(from, 1))
      return { ...m, items }
    }),
  }
}
