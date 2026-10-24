import { describe, expect, it } from 'vitest'
import { buildPlan, cutHistory, nextStep } from './goal'
import { EMPTY_PROFILE, type ProfileInfo } from './types'
import type { DietTarget } from '../targets/types'

const t = (id: string, startsOn: string, kcal: number, source: DietTarget['source'] = 'suggested'): DietTarget => ({ id, startsOn, kcal, proteinG: 90, carbG: 150, fatG: 40, source, setBy: 'me' })

describe('cut history for diet breaks (T-083)', () => {
  it('counts days since calories first went below the burn, and finds the target before', () => {
    const history = [t('a', '2026-08-01', 1600), t('b', '2026-08-08', 1350), t('c', '2026-08-15', 1200)]
    expect(cutHistory(history, history[2], 1600, '2026-10-10')).toEqual({ previousKcal: 1350, cutDays: 63 })
  })

  it('a break or a target set by hand starts the count again', () => {
    const afterBreak = [t('a', '2026-08-01', 1200), t('b', '2026-08-15', 1600), t('c', '2026-08-29', 1200)]
    expect(cutHistory(afterBreak, afterBreak[2], 1600, '2026-09-05').cutDays).toBe(7)
    const manual = [t('a', '2026-08-01', 1200), t('b', '2026-08-15', 1300, 'manual'), t('c', '2026-08-29', 1200)]
    expect(cutHistory(manual, manual[2], 1600, '2026-09-05')).toEqual({ previousKcal: null, cutDays: 7 })
    expect(cutHistory([], t('x', '2026-09-01', 1200), 1600, '2026-09-05')).toEqual({ previousKcal: null, cutDays: 4 })
  })
})

describe('the weekly check on the Food tab, stuck at the floor (T-083)', () => {
  const TODAY = '2026-10-29'
  const back = (n: number) => new Date(Date.parse(TODAY + 'T00:00:00Z') - n * 86_400_000).toISOString().slice(0, 10)
  const meena: ProfileInfo = {
    ...EMPTY_PROFILE, fullName: 'Meena', sex: 'female', birthDate: '1960-03-01', heightCm: 150, activity: 'desk', trainingDays: 1,
    experience: 'beginner', equipment: 'home', goal: 'lose', goalRate: -0.005, targetWeightKg: 45,
  }
  const flat = Array.from({ length: 29 }, (_, k) => ({ date: back(28 - k), kg: 50 }))

  it('passes the checks and a break offer through, with targets for the break', () => {
    const plan = buildPlan(meena, 50, TODAY).steps!
    expect(plan.atFloor).toBe(true)
    const history = [t('a', back(70), plan.burn), t('b', back(63), plan.goalKcal)]
    const step = nextStep(meena, 50, history[1], TODAY, 'me', { weighIns: flat, dayKcal: new Map(), history })!
    expect(step.hold).toBe(true)
    expect(step.values.kcal).toBe(plan.goalKcal)
    expect(step.checks).toHaveLength(5)
    expect(step.breakValues!.kcal).toBe(plan.burn)
  })
})
