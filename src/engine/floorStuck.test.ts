import { describe, expect, it } from 'vitest'
import { STUCK_CHECKS, weeklyCheck } from './steps'

const TODAY = '2026-10-29'
const day = (back: number) => new Date(Date.parse(TODAY + 'T00:00:00Z') - back * 86_400_000).toISOString().slice(0, 10)
const weighIns = (perWeek: number, days = 28) => Array.from({ length: days + 1 }, (_, k) => ({ date: day(days - k), kg: 60 + (perWeek * k) / 7 }))
// A 60 kg woman who burns 1,350 calories: her goal level is the 1,200 floor.
const atFloor = {
  burn: 1350, weightKg: 60, sex: 'female' as const, rate: -0.005,
  currentKcal: 1200, goalKcal: 1200, daysOnStep: 7, today: TODAY, weighIns: weighIns(0), dayKcal: new Map<string, number>(),
}

describe('stuck at the calorie floor (T-083)', () => {
  it('1. at the lowest safe level with weight not moving for 2 weeks, it shows checks, not a lower number', () => {
    const c = weeklyCheck(atFloor)!
    expect(c).toMatchObject({ kind: 'stuck', kcal: 1200, reason: 'Your weight has not moved much in 2 weeks. You are at the lowest safe calories.' })
    expect(c.checks).toEqual(STUCK_CHECKS)
    expect(c.breakKcal).toBeUndefined()
    expect(weeklyCheck({ ...atFloor, weighIns: weighIns(-0.1) })!.kind).toBe('stuck')
  })

  it('2. no card when weight falls at half the pace or more, without weigh-ins, or above the floor', () => {
    expect(weeklyCheck({ ...atFloor, weighIns: weighIns(-0.2) })).toBeNull()
    expect(weeklyCheck({ ...atFloor, weighIns: weighIns(-0.4) })!.kind).toBe('hold')
    expect(weeklyCheck({ ...atFloor, weighIns: [] })).toBeNull()
    expect(weeklyCheck({ ...atFloor, weighIns: weighIns(0).slice(0, 10) })).toBeNull()
    const man = { ...atFloor, burn: 2430, weightKg: 85, sex: 'male' as const, currentKcal: 1960, goalKcal: 1960 }
    expect(weeklyCheck(man)).toBeNull()
  })

  it('3. after 8 weeks of eating less, it also offers a 2-week break at the burn level', () => {
    expect(weeklyCheck({ ...atFloor, cutDays: 55 })!.breakKcal).toBeUndefined()
    const c = weeklyCheck({ ...atFloor, cutDays: 63 })!
    expect(c.breakKcal).toBe(1350)
    expect(c.checks!.at(-1)).toBe('You have eaten less for 9 weeks. A 2-week break at the calories you burn may help.')
  })

  it('4. a break lasts 2 weeks, then offers to go back to the calories before it', () => {
    const onBreak = { ...atFloor, currentKcal: 1350, previousKcal: 1200, weighIns: weighIns(0) }
    expect(weeklyCheck({ ...onBreak, daysOnStep: 7 })).toBeNull()
    expect(weeklyCheck({ ...onBreak, daysOnStep: 13 })).toBeNull()
    expect(weeklyCheck({ ...onBreak, daysOnStep: 14 })).toMatchObject({ kind: 'back', kcal: 1200, reason: 'Your 2-week break is over. Go back to 1,200 calories a day?' })
  })
})
