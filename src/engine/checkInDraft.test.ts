import { describe, expect, it } from 'vitest'
import { calorieStep, draftCheckIn, proteinStep } from './checkInDraft'
import type { ClientSummary } from './attention'
import type { WeekScores } from './coach'

// Spec T-293: check-in reply drafts.

const today = '2026-12-26'
const day = (n: number) => {
  const d = new Date(today + 'T00:00:00')
  d.setDate(d.getDate() - n)
  return d.toISOString().slice(0, 10)
}
/** Daily weigh-ins over 3 weeks, changing by `perDay` kg a day. */
const weights = (start: number, perDay: number) => Array.from({ length: 21 }, (_, i) => ({ date: day(20 - i), kg: Math.round((start + perDay * i) * 10) / 10 }))

const client = (o: Partial<ClientSummary> = {}): ClientSummary => ({
  clientId: 'c1',
  name: 'Asha Rao',
  goal: 'lose',
  trainingDays: 3,
  lastFoodOn: today,
  foodDays: 6,
  avgKcal: 1780,
  avgProteinG: 100,
  targetKcal: 1800,
  targetProteinG: 110,
  weighIns: weights(70, 0),
  workouts: 3,
  lastWorkoutOn: today,
  ...o,
})
const good: WeekScores = { energy: 4, sleep: 4, mood: 4, diet: 4, training: 4, hunger: 4 }
const target = { kcal: 1800, proteinG: 110, carbG: 200, fatG: 60 }

describe('check-in reply drafts (T-293)', () => {
  it('1. weight flat while on target: suggests a small calorie step, protein kept', () => {
    const d = draftCheckIn({ client: client(), checks: [good], target, latestKg: 70 })!
    expect(d.step?.values.kcal).toBe(1700)
    expect(d.step?.values.proteinG).toBe(110)
    expect(d.step?.line).toBe('Calories 1,800 → 1,700')
    expect(d.step?.evidence).toBe('calorie-step')
    expect(d.text).toContain('Hi Asha, well done: you logged food on 6 of 7 days.')
    expect(d.text).toContain('eat 1,700 calories a day')
    expect(d.text).toContain('Habit for this week:')
  })

  it('2. food logged on few days: no calorie change, the reply asks to follow the plan', () => {
    const d = draftCheckIn({ client: client({ foodDays: 3 }), checks: [good], target, latestKg: 70 })!
    expect(d.kind).toBe('follow-plan')
    expect(d.step).toBeNull()
    expect(d.text).toContain('Food was logged on 3 of 7 days')
    expect(calorieStep(client({ foodDays: 3 }), target)).toBeNull()
  })

  it('3. losing too fast: adds 150 calories', () => {
    const d = draftCheckIn({ client: client({ weighIns: weights(74, -0.15) }), checks: [good], target, latestKg: 71 })!
    expect(d.kind).toBe('slow-down')
    expect(d.step?.values.kcal).toBe(1950)
    expect(d.text).toContain('I added 150 calories a day')
  })

  it('4. weight going down well but protein set low: raises protein, calories the same', () => {
    const c = client({ weighIns: weights(72, -0.05) })
    const low = { kcal: 1800, proteinG: 80, carbG: 230, fatG: 60 }
    const d = draftCheckIn({ client: c, checks: [good], target: low, latestKg: 71 })!
    expect(d.step?.values.proteinG).toBe(115)
    expect(d.step?.values.kcal).toBe(1800)
    expect(d.step?.values.carbG).toBe(195)
    expect(d.text).toContain('your weight is going down at a healthy pace')
    expect(proteinStep(client({ goal: 'maintain' }), low, 71)).toBeNull()
  })

  it('5. gaining goal with flat weight: adds calories; no check-in means no draft', () => {
    expect(calorieStep(client({ goal: 'gain' }), target)?.values.kcal).toBe(1900)
    expect(draftCheckIn({ client: client(), checks: [], target, latestKg: 70 })).toBeNull()
  })

  it('6. on track with right targets: keeps everything the same', () => {
    const d = draftCheckIn({ client: client({ weighIns: weights(72, -0.05) }), checks: [good], target, latestKg: 68 })!
    expect(d.step).toBeNull()
    expect(d.text).toContain('We keep everything the same.')
  })
})
