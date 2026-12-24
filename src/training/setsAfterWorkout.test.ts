// Sets change after every workout, not once a week (spec T-177).
import { describe, expect, it } from 'vitest'
import { reviewWeek } from './progression'
import type { PastSession, Plan } from './types'

const s = (on: string, weightKg: number, reps: number): PastSession => ({
  performedOn: on,
  sets: [{ id: on, exerciseId: 'x', setIndex: 0, weightKg, reps, rir: null }],
})

const plan: Plan = {
  id: 'p',
  name: 'Upper',
  days: [
    {
      id: 'a',
      dayIndex: 0,
      name: 'Upper',
      exercises: [
        { exerciseId: 'bench-press', sets: 3, repMin: 6, repMax: 10 },
        { exerciseId: 'barbell-row', sets: 3, repMin: 6, repMax: 10 },
      ],
    },
  ],
}
const stronger = { 'bench-press': [s('b', 62.5, 8), s('a', 60, 8)] }
const easyChest = [{ muscle: 'chest' as const, recovery: 'healedEarly' as const, effort: 'easy' as const, pain: false, pump: 'low' as const }]

describe('after one workout (T-177)', () => {
  const base = { plan, week: 2, hardWeeks: 4, runDown: false, after: new Set(['chest' as const]) }
  it('1. looks only at the muscles just trained', () => {
    const r = reviewWeek({ ...base, histories: stronger, feedback: easyChest })
    expect(r.muscles.map((m) => m.muscle)).toEqual(['chest'])
  })
  it('2. adds one set at most, even when the answers say two', () => {
    const r = reviewWeek({ ...base, histories: stronger, feedback: easyChest })
    expect(r.muscles[0]).toMatchObject({ sets: 3, nextSets: 4, why: 'You’re getting stronger and healing early! So one more set.' })
    expect(r.proposed.days[0].exercises[0].sets).toBe(4)
  })
  it('3. never calls a light week, even when run down or past the hard weeks', () => {
    const r = reviewWeek({ ...base, week: 5, runDown: true, histories: {}, feedback: [] })
    expect(r).toMatchObject({ deload: false, why: 'Changes for your next workout.' })
  })
})

describe('the week review once sets change after each workout (T-177)', () => {
  const base = { plan, week: 2, hardWeeks: 4, runDown: false, setsAfterWorkout: true }
  it('4. keeps sets, so changes are not counted twice', () => {
    const r = reviewWeek({ ...base, histories: stronger, feedback: easyChest })
    expect(r.muscles.find((m) => m.muscle === 'chest')).toMatchObject({ sets: 3, nextSets: 3, why: 'Sets now change after each workout, so they stay here.' })
    expect(r.proposed).toEqual(plan)
  })
  it('5. still lowers a muscle set to Keep', () => {
    const big: Plan = { ...plan, priorities: { chest: 'keep' }, days: [{ ...plan.days[0], exercises: [{ ...plan.days[0].exercises[0], sets: 10 }, plan.days[0].exercises[1]] }] }
    const r = reviewWeek({ ...base, plan: big, histories: {}, feedback: [] })
    const chest = r.muscles.find((m) => m.muscle === 'chest')!
    expect(chest.nextSets).toBeLessThan(10)
  })
  it('6. still suggests a different exercise when something hurt', () => {
    const r = reviewWeek({ ...base, histories: {}, feedback: [{ muscle: 'chest', effort: 'right', pain: true }] })
    expect(r.muscles.find((m) => m.muscle === 'chest')!.decision?.swapExercise).toBe(true)
  })
  it('7. still calls the light week', () => {
    expect(reviewWeek({ ...base, week: 5, histories: {}, feedback: [] }).deload).toBe(true)
  })
})

describe('poor sleep from the weekly coach (T-231)', () => {
  const base = { plan, week: 2, hardWeeks: 4, runDown: false, after: new Set(['chest' as const]) }
  it('7. adds no sets after a workout, and says why', () => {
    const r = reviewWeek({ ...base, histories: stronger, feedback: easyChest, holdSets: true })
    expect(r.muscles[0]).toMatchObject({ sets: 3, nextSets: 3, why: 'Your sleep was poor, so sets stay the same this week.' })
    expect(r.proposed.days[0].exercises[0].sets).toBe(3)
  })
})
