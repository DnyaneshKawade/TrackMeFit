// What to eat now (spec T-190): foods that fit the calories and protein left
// today. The person's own usual foods come first. Pure, no I/O, and every
// pick says why. It only suggests; nothing is logged without a tap.

import type { DietTag, Food } from '../food/types'
import { serving, tagsOf } from '../food/smart'

export interface FitsInput {
  kcalLeft: number
  proteinLeft: number
  /** Foods to choose from, own foods included. */
  foods: Food[]
  /** How many times the person logged each food id lately. */
  times: Map<string, number>
  /** Foods the person's diet or today's choice leaves out. */
  excluded: Set<DietTag>
}

export interface FitPick {
  food: Food
  /** One serving, the amount we suggest. */
  grams: number
  amount: string
  kcal: number
  proteinG: number
  reason: string
}

/** Below this, there is not enough left to suggest a food. */
export const MIN_KCAL_LEFT = 100
/** Protein still needed before we sort by protein. */
const PROTEIN_WORTH = 10
/** Foods smaller than this are not a meal or a snack. */
const MIN_FOOD_KCAL = 50
const PICKS = 3
/** Fried foods and sweets are never suggested, as in the meal plan (T-068b). */
const TREAT = /\b(fried|fry|pakora|pakoda|bhaji|bhajia|samosa|kachori|vada|wada|bhatura|puri|poori|jalebi|gulab|halwa|ladoo|laddu|barfi|burfi|mithai|sweet|kheer|rasgulla|rasmalai|chips|namkeen|bhujia|biscuit|cookie|cake|pastry|ice cream|kulfi|chocolate|candy|soda|cola|pizza|burger|noodles|maggi)\b/i

export function whatFits(i: FitsInput): FitPick[] {
  if (i.kcalLeft < MIN_KCAL_LEFT) return []
  const wantProtein = i.proteinLeft >= PROTEIN_WORTH
  const seen = new Set<string>()
  const scored: { pick: FitPick; score: number }[] = []
  for (const food of i.foods) {
    const key = food.name.toLowerCase()
    // Only foods with a real household amount, so the suggestion is easy to eat.
    if (seen.has(key) || !food.portions.length || TREAT.test(food.name)) continue
    seen.add(key)
    const times = i.times.get(food.id) ?? 0
    // Ready dishes, or foods the person already eats: not raw items or packs.
    if (times < 2 && food.source !== 'trackMeFit' && food.source !== 'community' && food.source !== 'user') continue
    const one = serving(food)
    if (one.kcal < MIN_FOOD_KCAL || one.kcal > i.kcalLeft) continue
    const tags = tagsOf(food)
    if ([...tags].some((t) => i.excluded.has(t))) continue
    const own = times >= 2
    const perCal = one.proteinG / one.kcal
    // Own foods get a lift, so the list feels like the person's kitchen.
    const score = (wantProtein ? perCal * 100 : one.kcal / i.kcalLeft) * (own ? 1.5 : 1) + Math.min(times, 10) / 100
    const parts = [`Fits your ${Math.round(i.kcalLeft)} calories left.`]
    if (wantProtein && one.proteinG >= 1) parts.push(`Gives ${Math.round(one.proteinG)} g of your ${Math.round(i.proteinLeft)} g protein left.`)
    if (own) parts.unshift('You often eat this.')
    scored.push({
      pick: { food, grams: one.grams, amount: food.portions[0].label, kcal: one.kcal, proteinG: one.proteinG, reason: parts.join(' ') },
      score,
    })
  }
  scored.sort((a, b) => b.score - a.score || a.pick.food.name.localeCompare(b.pick.food.name))
  return scored.slice(0, PICKS).map((s) => s.pick)
}
