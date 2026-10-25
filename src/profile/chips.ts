// "Made for you" words on the plans (spec T-159): the person's name on the
// plan, and small chips from their own answers.

import type { DietPref, Equipment, GoalChoice } from './types'

const GOAL: Record<GoalChoice, string> = { lose: 'Lose fat', recomp: 'Lose fat, build muscle', gain: 'Build muscle', maintain: 'Stay as I am' }
const DIET: Record<DietPref, string> = { veg: 'Veg', eggetarian: 'Egg', nonveg: 'Non-veg', vegan: 'Vegan', jain: 'Jain' }
const PLACE: Record<Equipment, string> = { gym: 'Gym', home: 'Home', none: 'No equipment' }

/** "Riya’s" from "Riya Shah", or "Your" without a name. */
export function owner(name?: string | null): string {
  const first = name?.trim().split(/\s+/)[0]
  return first ? `${first}’s` : 'Your'
}

/** Chips for the meal plan: goal and food choice. */
export function mealChips(p: { goal?: GoalChoice | null; dietPref: DietPref | null }): string[] {
  return [p.goal && GOAL[p.goal], p.dietPref && DIET[p.dietPref]].filter((c): c is string => !!c)
}

/** Chips for a workout plan: days a week, goal and place. */
export function trainingChips(days: number, p: { goal?: GoalChoice | null; equipment: Equipment | null } | null): string[] {
  return [days ? `${days} ${days === 1 ? 'day' : 'days'}` : null, p?.goal && GOAL[p.goal], p?.equipment && PLACE[p.equipment]].filter((c): c is string => !!c)
}
