// "For you" lines on Ask answers (spec T-246). Pure: uses only what the app
// already knows, on the phone. Nothing is saved or sent.

import type { AskCard } from '../ask/types'

export interface AskMe {
  firstName?: string
  weightKg?: number | null
  goal?: 'lose' | 'maintain' | 'gain' | 'recomp' | null
  diet?: 'veg' | 'eggetarian' | 'nonveg' | 'vegan' | 'jain' | null
  kcal?: number | null
  proteinG?: number | null
  /** Health answers from setup, e.g. { diabetes: true }. */
  medical?: Record<string, boolean>
}

const PROTEIN = new Set(['protein-how-much', 'protein-veg', 'protein-whey', 'protein-timing', 'gain-muscle', 'gain-skinny-fat', 'protein-kidney'])
const CALORIES = new Set(['loss-how', 'loss-slow', 'loss-belly', 'loss-speed', 'loss-count-calories', 'gain-how', 'myth-metabolism'])
const VEG_PICKS: Record<string, string> = {
  veg: 'Good veg picks: paneer, curd, dal, chana and soya.',
  jain: 'Good Jain picks: paneer, curd, moong dal and soya.',
  vegan: 'Good vegan picks: tofu, soya, dal, chana and peanuts.',
  eggetarian: 'Good picks: eggs, paneer, curd, dal and soya.',
}
const GOAL: Record<string, string> = {
  lose: 'Your goal is to lose fat, so keep protein high.',
  gain: 'Your goal is to gain, so eat a little extra each day.',
  recomp: 'Your goal is to swap fat for muscle. Lift and keep protein high.',
}

/** Up to three short lines that fit this person. Empty when we know nothing useful. */
export function forYou(card: AskCard, me: AskMe): string[] {
  const out: string[] = []
  const med = me.medical ?? {}
  const kg = me.weightKg && me.weightKg > 0 ? Math.round(me.weightKg) : null
  if (PROTEIN.has(card.id)) {
    if (med.kidney) return ['You told us about kidney trouble. Ask your doctor how much protein is right.']
    if (me.proteinG) out.push(`Your protein target is ${Math.round(me.proteinG)} g a day.`)
    else if (kg) out.push(`At ${kg} kg, aim for about ${Math.round(kg * 1.4)} to ${Math.round(kg * 1.6)} g a day.`)
    if (me.diet && VEG_PICKS[me.diet]) out.push(VEG_PICKS[me.diet])
  }
  if (card.id === 'water-how-much' && kg) out.push(`At ${kg} kg, about ${(Math.round(kg * 0.35) / 10).toFixed(1)} litres a day is a good start.`)
  if (CALORIES.has(card.id) && !med.eatingDisorder) {
    if (me.kcal) out.push(`Your target is ${Math.round(me.kcal)} calories a day.`)
    if (me.goal && GOAL[me.goal]) out.push(GOAL[me.goal])
  }
  if (card.id === 'cond-diabetes' && med.diabetes) out.push('You told us you have diabetes. Check food changes with your doctor.')
  if (card.id === 'women-pregnancy' && med.pregnant) out.push('You told us you are pregnant. Your doctor knows what is safe for you.')
  return out.slice(0, 3)
}

/** "Asha, here is what helps." or null with no name. */
export function hello(me: AskMe): string | null {
  const name = me.firstName?.trim()
  return name ? `${name}, here is what helps.` : null
}
