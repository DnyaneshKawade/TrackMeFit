// 60-and-over defaults, rep ranges and rest (spec T-082l).
import { describe, expect, it } from 'vitest'
import { targetRir } from '../engine/training'
import { exerciseById } from './exercises'
import { restAfterSet, restSeconds } from './restTimer'
import { repRange, suggestPlan } from './starterPlan'

const ex = (id: string) => exerciseById.get(id)!

describe('60 and over, rep ranges and rest (T-082l)', () => {
  it('1. from 60, the starter plan has at most 4 days, 8-12 reps on big lifts and low first sets', () => {
    const young = suggestPlan({ days: 3, experience: 'intermediate', where: 'gym', age: 40 })
    const older = suggestPlan({ days: 3, experience: 'intermediate', where: 'gym', age: 64 })
    expect(suggestPlan({ days: 6, experience: 'intermediate', where: 'gym', age: 64 }).reasons).toContain(
      'This plan has 4 workouts a week. At 60 and over, rest days help you recover.',
    )
    expect(older.reasons).toContain('Add a balance or carry move too, like a farmer’s walk.')
    const squat = older.plan.days[0].exercises.find((e) => e.exerciseId === 'back-squat')!
    expect([squat.repMin, squat.repMax]).toEqual([8, 12])
    const sets = (p: typeof young) => p.plan.days[0].exercises.reduce((n, e) => n + e.sets, 0)
    expect(sets(older)).toBeLessThan(sets(young))
  })

  it('2. from 60, big lifts keep 2 or more reps left, even in the last hard week', () => {
    expect(targetRir(4, 4, false)).toBe(1)
    expect(targetRir(4, 4, false, false, true)).toBe(2)
    expect(targetRir(4, 4, true, false, true)).toBe(0) // one-joint moves can still go to failure
  })

  it('3. rep ranges: big lifts 6-10, other compounds 8-12, one-joint 10-15, calves and abs 10-20', () => {
    expect(repRange(ex('bench-press'))).toEqual([6, 10])
    expect(repRange(ex('bench-press'), true)).toEqual([8, 12])
    expect(repRange(ex('db-bench-press'))).toEqual([8, 12])
    expect(repRange(ex('db-curl'))).toEqual([10, 15])
    expect(repRange(ex('standing-calf-raise'))).toEqual([10, 20])
    expect(repRange(ex('cable-crunch'))).toEqual([10, 20])
  })

  it('4. rest: 3 minutes for squats and deadlifts, 30 s more after failure and from 60', () => {
    expect(restSeconds(ex('back-squat'))).toBe(180)
    expect(restSeconds(ex('bench-press'))).toBe(150)
    expect(restSeconds(ex('bench-press'), true)).toBe(180)
    expect(restSeconds(ex('db-curl'), true)).toBe(90)
    expect(restSeconds({ ...ex('back-squat'), restSec: 120 }, true)).toBe(120) // the person's own time wins
    expect(restAfterSet([ex('db-curl')], 'db-curl', { failure: true })).toBe(120)
  })

  it('T-180. from 60, 3 days is our pick, but 4 is allowed when asked; gentle reps stay', () => {
    const four = suggestPlan({ days: 4, experience: 'intermediate', where: 'gym', age: 64 })
    expect(four.plan.days).toHaveLength(4)
    expect(four.reasons).toContain('At 60 and over, we suggest 3 workouts a week. 4 is fine if you recover well.')
    expect(suggestPlan({ days: 6, experience: 'advanced', where: 'gym', age: 70 }).plan.days).toHaveLength(4)
    expect(suggestPlan({ days: 3, experience: 'intermediate', where: 'gym', age: 64 }).reasons.join(' ')).not.toContain('we suggest 3')
    const big = four.plan.days.flatMap((d) => d.exercises).filter((e) => ['back-squat', 'bench-press'].includes(e.exerciseId))
    expect(big.length).toBeGreaterThan(0)
    for (const e of big) expect([e.repMin, e.repMax]).toEqual([8, 12])
  })
})
