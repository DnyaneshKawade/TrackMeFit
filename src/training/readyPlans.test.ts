import { describe, expect, it } from 'vitest'
import type { Experience, Muscle } from '../engine/training'
import { exerciseById, type Equipment } from './exercises'
import { bestPlan, fits, READY_PLANS, toPlan } from './readyPlans'
import type { Where } from './starterPlan'
import { checkPlan } from './types'

const NAMES = [
  'Fit in 2 Days', 'Strong Start', 'Get Strong', 'Strong and Fit', 'Big and Strong', 'Muscle Plus', 'Full Power', 'Home Strong',
  'Home Strong Plus', 'Fit Anywhere', 'Strong Legs', 'Big Arms', 'Big Chest', 'Strong Back', 'Fit for Life (60 and above)', 'Small Gym Plan',
]
const byId = (id: string) => READY_PLANS.find((p) => p.id === id)!
const KIT: Record<Where, Equipment[] | null> = { gym: null, home: ['dumbbell', 'bodyweight', 'kettlebell'], none: ['bodyweight'] }

describe('ready-made plan data (T-135)', () => {
  it('has the 16 plans with plain names and a line each', () => {
    expect(READY_PLANS.map((p) => p.name)).toEqual(NAMES)
    expect(new Set(READY_PLANS.map((p) => p.id)).size).toBe(16)
    for (const p of READY_PLANS) expect(p.line).toMatch(/^\d days a week/)
  })

  it('uses only library exercises, 2 to 4 sets, no repeat in a day and at most 10 sets per muscle per day', () => {
    for (const p of READY_PLANS)
      for (const [day, items] of p.days) {
        const perMuscle = new Map<Muscle, number>()
        for (const [id, sets] of items) {
          const e = exerciseById.get(id)
          expect(e, `${p.name} ${day}: ${id}`).toBeDefined()
          expect(sets).toBeGreaterThanOrEqual(2)
          expect(sets).toBeLessThanOrEqual(4)
          perMuscle.set(e!.primary, (perMuscle.get(e!.primary) ?? 0) + sets)
        }
        expect(new Set(items.map(([id]) => id)).size, `${p.name} ${day}`).toBe(items.length)
        for (const [m, n] of perMuscle) expect(n, `${p.name} ${day} ${m}`).toBeLessThanOrEqual(10)
      }
  })

  it('home and no-equipment plans use only that kit, and the small gym plan needs no machines or cables', () => {
    for (const p of READY_PLANS) {
      const kit = p.id === 'small-gym' ? ['barbell', 'dumbbell', 'bodyweight'] : KIT[p.kit]
      if (!kit) continue
      for (const [, items] of p.days) for (const [id] of items) expect(kit, `${p.name}: ${id}`).toContain(exerciseById.get(id)!.equipment)
    }
    expect(byId('small-gym').kit).toBe('gym')
  })

  it('each plan opens as a plan that can be saved, with its days in order', () => {
    for (const p of READY_PLANS) {
      const plan = toPlan(p)
      expect(checkPlan(plan), p.name).toEqual([])
      expect(plan.name).toBe(p.name)
      expect(plan.days.map((d) => d.dayIndex)).toEqual(p.days.map((_, i) => i))
    }
  })

  it('Fit for Life uses 8 to 12 reps on big lifts; focus plans mark their muscles Grow more', () => {
    const life = toPlan(byId('fit-for-life'))
    const squat = life.days[0].exercises.find((e) => e.exerciseId === 'goblet-squat')!
    expect([squat.repMin, squat.repMax]).toEqual([8, 12])
    expect(life.days.flatMap((d) => d.exercises).some((e) => e.exerciseId === 'farmers-walk')).toBe(true)
    expect(toPlan(byId('big-arms')).priorities).toEqual({ biceps: 'more', triceps: 'more' })
    expect(toPlan(byId('strong-back')).priorities).toEqual({ back: 'more' })
    expect(toPlan(byId('strong-start')).priorities).toBeUndefined()
  })
})

describe('best plan for you (T-135)', () => {
  const name = (days: number, experience: Experience, where: Where, age?: number) => bestPlan({ days, experience, where, age }).plan.name

  it('picks from days a week, experience and where you train', () => {
    expect(name(2, 'intermediate', 'gym')).toBe('Fit in 2 Days')
    expect(name(3, 'beginner', 'gym')).toBe('Strong Start')
    expect(name(3, 'intermediate', 'gym')).toBe('Get Strong')
    expect(name(4, 'intermediate', 'gym')).toBe('Strong and Fit')
    expect(name(5, 'advanced', 'gym')).toBe('Muscle Plus')
    expect(name(6, 'advanced', 'gym')).toBe('Full Power')
    expect(name(3, 'beginner', 'home')).toBe('Home Strong')
    expect(name(4, 'intermediate', 'home')).toBe('Home Strong Plus')
    expect(name(3, 'beginner', 'none')).toBe('Fit Anywhere')
    expect(name(6, 'beginner', 'gym')).toBe('Strong Start')
  })

  it('from 60 picks Fit for Life, with the reasons', () => {
    const b = bestPlan({ days: 5, experience: 'intermediate', where: 'gym', age: 64 })
    expect(b.plan.name).toBe('Fit for Life (60 and above)')
    expect(b.reasons).toEqual([
      'It is made for people 60 and over.',
      'At 60 and over, 3 workouts a week help you recover.',
      'It suits people who lift 1 to 3 years.',
      'It fits where you train.',
      'The app still sets your sets and weights each week.',
    ])
    expect(name(3, 'beginner', 'none', 70)).toBe('Fit Anywhere')
  })

  it('never picks a plan the person cannot do, a focus plan, or Fit for Life under 60', () => {
    for (const where of ['gym', 'home', 'none'] as Where[])
      for (const experience of ['beginner', 'intermediate', 'advanced'] as Experience[])
        for (let days = 0; days <= 7; days++)
          for (const age of [null, 30, 59, 60, 80]) {
            const b = bestPlan({ days, experience, where, age })
            expect(fits(b.plan, where)).toBe(true)
            expect(b.plan.focus).toBeUndefined()
            if (!age || age < 60) expect(b.plan.older).toBeFalsy()
            expect(b.reasons.length).toBeGreaterThan(1)
          }
  })

  it('says the days match when they do', () => {
    expect(bestPlan({ days: 4, experience: 'intermediate', where: 'gym' }).reasons[0]).toBe('It has 4 workouts a week, like your answer.')
    expect(bestPlan({ days: 6, experience: 'beginner', where: 'gym' }).reasons[0]).toBe('It has 3 workouts a week.')
  })
})
