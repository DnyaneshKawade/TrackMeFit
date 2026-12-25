import { describe, expect, it } from 'vitest'
import { clientFlags, type ClientSummary } from './attention'
import { quickReplies, suggestedMessage, weekReview } from './coachReplies'

// Spec T-286: Coach Today and the week review.

const TODAY = '2026-10-15'
const base: ClientSummary = {
  clientId: 'c1', name: 'Asha Rao', goal: 'lose', trainingDays: 3, lastFoodOn: TODAY, foodDays: 6,
  avgKcal: 1640, avgProteinG: 92, targetKcal: 1600, targetProteinG: 100,
  weighIns: [{ date: '2026-10-01', kg: 70 }, { date: '2026-10-08', kg: 69.6 }, { date: TODAY, kg: 69.2 }],
  workouts: 3, lastWorkoutOn: TODAY,
}

describe('coach replies (T-286)', () => {
  it('1. every flag has a kind and gets its own kind message, with the reason', () => {
    const flags = clientFlags({ ...base, lastFoodOn: '2026-10-10', workouts: 0 }, TODAY)
    expect(flags.every((f) => f.kind)).toBe(true)
    const m = suggestedMessage(flags, 'Asha')
    expect(m.text).toBe('Hi Asha, I missed your food log. Is all okay? Just log today\'s breakfast.')
    expect(m.why).toBe('No food logged for 5 days.')
  })
  it('2. an on-track client gets a well done', () => {
    expect(clientFlags(base, TODAY)).toEqual([])
    expect(suggestedMessage([], 'Asha')).toEqual({ text: 'Great week, Asha! You stayed on track. Keep going.', why: 'On track this week. Praise keeps people going.' })
    expect(quickReplies([], 'Asha')).toEqual(['Great week, Asha! You stayed on track. Keep going.'])
  })
  it('3. quick replies: one per kind of flag, at most two, then a thanks', () => {
    const flags = clientFlags({ ...base, avgProteinG: 50, workouts: 0, weighIns: [] }, TODAY)
    const r = quickReplies(flags, 'Asha')
    expect(r).toHaveLength(3)
    expect(r[0]).toMatch(/workouts/)
    expect(r[2]).toBe('Thanks for logging, Asha. Small steps add up.')
  })
  it('4. week review shows five tiles and marks what to look at', () => {
    const t = weekReview(base)
    expect(t.map((x) => [x.label, x.value, x.good])).toEqual([
      ['Food days', '6 of 7', true],
      ['Calories', '1,640', true],
      ['Protein', '92 g', true],
      ['Workouts', '3 of 3', true],
      ['Weight', '−0.3 kg', true],
    ])
    const bad = weekReview({ ...base, foodDays: 2, avgKcal: 2200, workouts: 0, weighIns: [] })
    expect(bad.filter((x) => !x.good).map((x) => x.label)).toEqual(['Food days', 'Calories', 'Workouts', 'Weight'])
    expect(bad[4].note).toBe('no weigh-in yet')
  })
})
