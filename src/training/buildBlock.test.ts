import { describe, expect, it } from 'vitest'
import type { Muscle } from '../engine/training'
import { exerciseById } from './exercises'
import { BUILD_MUSCLES, suggestPlan, type StarterChoices } from './starterPlan'
import type { Plan } from './types'

const base: StarterChoices = { days: 4, experience: 'intermediate', where: 'gym' }
const of = (plan: Plan, m: Muscle) => plan.days.flatMap((d) => d.exercises).filter((e) => exerciseById.get(e.exerciseId)!.primary === m)
const setsOf = (plan: Plan, m: Muscle) => of(plan, m).reduce((n, e) => n + e.sets, 0)

describe('build my own block (T-136)', () => {
  it('with every muscle on Grow and no focus, the plan is the usual suggested plan', () => {
    expect(suggestPlan({ ...base, priorities: {}, focus: null })).toEqual(suggestPlan(base))
  })

  it('a focus muscle gets an extra exercise on its days, more sets, Grow more and a reason', () => {
    const usual = suggestPlan(base).plan
    const { plan, reasons } = suggestPlan({ ...base, focus: 'chest' })
    for (const d of plan.days) {
      const before = usual.days[d.dayIndex].exercises.length
      const trains = of({ ...usual, days: [usual.days[d.dayIndex]] }, 'chest').length > 0
      expect(d.exercises.length).toBe(before + (trains ? 1 : 0))
    }
    expect(of(plan, 'chest').map((e) => e.exerciseId)).toContain('cable-fly')
    expect(setsOf(plan, 'chest')).toBeGreaterThan(setsOf(usual, 'chest'))
    expect(plan.priorities).toEqual({ chest: 'more' })
    expect(reasons).toContain('Chest is your focus. It gets an extra exercise and more sets.')
  })

  it('a glutes focus adds a glute move on leg days; at home it uses home kit', () => {
    const { plan } = suggestPlan({ ...base, focus: 'glutes' })
    expect(plan.days.filter((d) => d.exercises.some((e) => e.exerciseId === 'hip-thrust')).map((d) => d.name)).toEqual(['Lower A', 'Lower B'])
    const home = suggestPlan({ ...base, where: 'home', focus: 'chest' }).plan
    expect(of(home, 'chest').map((e) => e.exerciseId)).toContain('db-fly')
  })

  it('a kept muscle keeps one exercise a week, fewer sets, Keep and a reason', () => {
    const usual = suggestPlan(base).plan
    const { plan, reasons } = suggestPlan({ ...base, priorities: { biceps: 'keep', calves: 'keep' } })
    expect(of(plan, 'biceps')).toHaveLength(1)
    expect(of(plan, 'calves')).toHaveLength(1)
    expect(setsOf(plan, 'biceps')).toBeLessThan(setsOf(usual, 'biceps'))
    expect(plan.priorities).toEqual({ biceps: 'keep', calves: 'keep' })
    expect(reasons).toContain('On Keep: Biceps, Calves. They get fewer sets, enough to hold the muscle.')
  })

  it('the focus wins over Keep, and every day keeps at least 3 exercises', () => {
    const all = Object.fromEntries(BUILD_MUSCLES.map((m) => [m, 'keep' as const]))
    for (const days of [2, 3, 4, 5, 6]) {
      const { plan } = suggestPlan({ ...base, days, priorities: all, focus: 'back' })
      expect(plan.priorities?.back).toBe('more')
      for (const d of plan.days) expect(d.exercises.length, `${days} days, ${d.name}`).toBeGreaterThanOrEqual(3)
      for (const d of plan.days) for (const e of d.exercises) expect(e.sets).toBeLessThanOrEqual(4)
    }
  })
})
