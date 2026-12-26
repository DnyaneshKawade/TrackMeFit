import { describe, expect, it } from 'vitest'
import { missingAnswers, startKit } from './startKit'
import { rescaleMealPlan } from './mealRescale'
import { buildMealPlan } from './mealPlan'
import { EMPTY_PROFILE, type ProfileInfo } from '../profile/types'
import { PLAN_FOODS_BY_ID, planFoodsFor, proteinPicksFor } from '../profile/planFoods'
import { excludedTags } from '../profile/dietRules'

// Spec T-295: starting plan for a new client, and meal plans that follow new targets.

const TODAY = '2026-12-26'
const asha: ProfileInfo = {
  ...EMPTY_PROFILE,
  fullName: 'Asha Rao',
  sex: 'female',
  birthDate: '1994-05-01',
  heightCm: 160,
  activity: 'desk',
  trainingDays: 3,
  experience: 'beginner',
  equipment: 'gym',
  goal: 'lose',
  goalRate: -0.005,
  dietPref: 'veg',
  onboardedAt: '2026-12-20T00:00:00Z',
}

describe('starting plan (T-295)', () => {
  it('1. proposes safe targets and a 3-day plan from the sign-up answers', () => {
    const kit = startKit(asha, 70, TODAY)!
    expect(kit.targets!.kcal).toBeGreaterThanOrEqual(1200)
    expect(kit.targets!.proteinG).toBeGreaterThan(80)
    expect(kit.targetReasons.length).toBeGreaterThan(0)
    expect(kit.plan!.days).toHaveLength(3)
    expect(kit.doctorFirst).toEqual([])
  })

  it('2. health answers that need a doctor first are named; pregnancy gets no calorie targets', () => {
    const kit = startKit({ ...asha, medical: { heart: true, pregnant: true } }, 70, TODAY)!
    expect(kit.doctorFirst).toEqual(['heart or blood pressure', 'pregnancy or breastfeeding'])
    expect(kit.targets).toBeNull()
    expect(kit.health.length).toBe(2)
  })

  it('3. no kit without the answers it needs, and says which are missing', () => {
    expect(startKit({ ...asha, heightCm: null }, 70, TODAY)).toBeNull()
    expect(startKit(asha, null, TODAY)).toBeNull()
    expect(missingAnswers({ ...asha, heightCm: null, goal: null })).toEqual(['height', 'goal'])
  })
})

describe('meal plan follows new targets (T-295)', () => {
  const excluded = excludedTags('veg', [], [])
  const picks = proteinPicksFor(excluded).slice(0, 3).flatMap((p) => p.foods)
  const plan = buildMealPlan({ targets: { kcal: 1800, proteinG: 110, carbG: 200, fatG: 60 }, weightKg: 70, base: [], picks, foods: planFoodsFor(excluded) })

  it('4. keeps the same foods and lands near the new calories and protein', () => {
    const to = { kcal: 1600, proteinG: 120, carbG: 160, fatG: 55 }
    const next = rescaleMealPlan(plan, to, PLAN_FOODS_BY_ID)
    const ids = (p: typeof plan) => p.meals.flatMap((m) => m.items.map((i) => i.foodId))
    expect(ids(next)).toEqual(ids(plan))
    expect(Math.abs(next.totals.kcal - 1600)).toBeLessThanOrEqual(1600 * 0.08)
    expect(Math.abs(next.totals.proteinG - 120)).toBeLessThanOrEqual(8)
    expect(next.targets).toEqual(to)
    expect(next.notes[0]).toBe('Amounts changed to fit the new targets. Your foods stay the same.')
  })

  it('5. a small calorie step changes amounts a little, never to nothing', () => {
    const next = rescaleMealPlan(plan, { kcal: 1700, proteinG: 110, carbG: 185, fatG: 56 }, PLAN_FOODS_BY_ID)
    expect(Math.abs(next.totals.kcal - 1700)).toBeLessThanOrEqual(1700 * 0.08)
    for (const m of next.meals) for (const i of m.items) expect(i.grams).toBeGreaterThan(0)
  })
})
