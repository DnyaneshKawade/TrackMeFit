// When a coach changes a client's targets, the meal plan follows (spec
// T-295). Remaking a diet chart by hand each time is a big weekly job.
// This keeps the client's own foods and only changes amounts: protein foods
// move together and the rest move together, so both calories and protein
// land near the new targets. Pure, no I/O.

import { amountHint, CLOSE_ENOUGH, macrosFor, type MealPlan, type PlanFood, type PlanItem } from './mealPlan'
import type { Macros } from './diet'

const PROTEIN_GROUPS = new Set(['pulse', 'dairy', 'soy', 'egg', 'meat', 'fish', 'supplement'])
const round1 = (n: number) => Math.round(n * 10) / 10
const ZERO: Macros = { kcal: 0, proteinG: 0, carbG: 0, fatG: 0 }
const add = (a: Macros, b: Macros): Macros => ({ kcal: a.kcal + b.kcal, proteinG: round1(a.proteinG + b.proteinG), carbG: round1(a.carbG + b.carbG), fatG: round1(a.fatG + b.fatG) })
const clamp = (n: number) => Math.min(2, Math.max(0.5, n))

/** An item at new grams: from its plan food when known, else in proportion. */
function resize(item: PlanItem, grams: number, food: PlanFood | undefined): PlanItem {
  if (food) {
    const step = food.stepG ?? 5
    const g = Math.max(food.minG ?? step, Math.round(grams / step) * step)
    return { ...item, grams: g, macros: macrosFor(food, g), hint: amountHint(food, g) ?? item.hint }
  }
  const g = Math.max(5, Math.round(grams / 5) * 5)
  const k = g / item.grams
  const m = item.macros
  return { ...item, grams: g, macros: { kcal: Math.round(m.kcal * k), proteinG: round1(m.proteinG * k), carbG: round1(m.carbG * k), fatG: round1(m.fatG * k) } }
}

/** The plan with amounts changed to fit new targets, foods kept. */
export function rescaleMealPlan(plan: MealPlan, to: Macros, foods: Map<string, PlanFood>): MealPlan {
  const isProtein = (i: PlanItem) => PROTEIN_GROUPS.has(foods.get(i.foodId)?.group ?? '')
  const items = plan.meals.flatMap((m) => m.items)
  const sum = (list: PlanItem[], k: keyof Macros) => list.reduce((s, i) => s + i.macros[k], 0)
  const prot = items.filter(isProtein)
  const rest = items.filter((i) => !isProtein(i))
  const [kp, ko, pp, po] = [sum(prot, 'kcal'), sum(rest, 'kcal'), sum(prot, 'proteinG'), sum(rest, 'proteinG')]

  // Solve a*kp + b*ko = kcal and a*pp + b*po = protein for the two scales.
  let a = 1
  let b = 1
  const det = kp * po - ko * pp
  if (prot.length && rest.length && Math.abs(det) > 1e-6) {
    a = clamp((to.kcal * po - ko * to.proteinG) / det)
    b = clamp((kp * to.proteinG - to.kcal * pp) / det)
    // With a clamped, the rest still fills the calories.
    b = clamp(ko ? (to.kcal - a * kp) / ko : b)
  } else {
    a = b = clamp((kp + ko) ? to.kcal / (kp + ko) : 1)
  }

  const sized = plan.meals.map((m) => m.items.map((i) => resize(i, i.grams * (isProtein(i) ? a : b), foods.get(i.foodId))))

  // Rounding to whole roti, eggs and spoons leaves a gap. Close it one step
  // at a time, picking the step that brings calories and protein closest.
  const err = (k: number, p: number) => Math.abs(k - to.kcal) / 50 + Math.abs(p - to.proteinG) / 5
  let kcal = sized.flat().reduce((s, i) => s + i.macros.kcal, 0)
  let protein = sized.flat().reduce((s, i) => s + i.macros.proteinG, 0)
  for (let round = 0; round < 40; round++) {
    type Move = { m: number; j: number; item: PlanItem; e: number }
    let best = null as Move | null
    sized.forEach((items, m) =>
      items.forEach((item, j) => {
        const food = foods.get(item.foodId)
        const step = food?.stepG ?? 5
        for (const dir of [1, -1]) {
          const g = item.grams + dir * step
          const orig = plan.meals[m].items[j].grams
          if (g < (food?.minG ?? step) || g > orig * 2 || g < orig / 2) continue
          const next = resize(item, g, food)
          const e = err(kcal - item.macros.kcal + next.macros.kcal, protein - item.macros.proteinG + next.macros.proteinG)
          if (!best || e < best.e) best = { m, j, item: next, e }
        }
      }),
    )
    const move = best
    if (!move || move.e >= err(kcal, protein) - 1e-9) break
    const { m, j, item } = move
    kcal += item.macros.kcal - sized[m][j].macros.kcal
    protein += item.macros.proteinG - sized[m][j].macros.proteinG
    sized[m][j] = item
  }

  const meals = plan.meals.map((m, k) => ({ ...m, items: sized[k], macros: sized[k].reduce((s, i) => add(s, i.macros), ZERO) }))
  const totals = meals.reduce((s, m) => add(s, m.macros), ZERO)
  const onTarget = Math.abs(totals.kcal - to.kcal) <= to.kcal * CLOSE_ENOUGH && Math.abs(totals.proteinG - to.proteinG) <= 5
  const note = 'Amounts changed to fit the new targets. Your foods stay the same.'
  return { ...plan, targets: to, meals, totals, onTarget, notes: [note, ...plan.notes.filter((n) => n !== note)] }
}
