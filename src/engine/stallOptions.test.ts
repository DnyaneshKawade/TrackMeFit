import { describe, expect, it } from 'vitest'
import { stallOptions, weeklyCheck } from './steps'

const TODAY = '2026-10-29'
const day = (back: number) => new Date(Date.parse(TODAY + 'T00:00:00Z') - back * 86_400_000).toISOString().slice(0, 10)
const weighIns = (perWeek: number, days = 28) => Array.from({ length: days + 1 }, (_, k) => ({ date: day(days - k), kg: 60 + (perWeek * k) / 7 }))
const atFloor = {
  burn: 1350, weightKg: 60, sex: 'female' as const, rate: -0.005,
  currentKcal: 1200, goalKcal: 1200, daysOnStep: 7, today: TODAY, weighIns: weighIns(0), dayKcal: new Map<string, number>(),
}

describe('diet extras (T-047)', () => {
  it('4. stuck at the lowest safe level: eat a bit more, or stop the diet, each with a reason', () => {
    expect(weeklyCheck(atFloor)!.options).toEqual([
      { kind: 'end', kcal: 1350, reason: 'Stop the diet. Eat 1,350 calories a day to keep your new weight.' },
    ])
    expect(stallOptions(1500, 2000)).toEqual([
      { kind: 'ease', kcal: 1650, reason: 'Eat 1,650 calories a day. You lose slower, but it is easier.' },
      { kind: 'end', kcal: 2000, reason: 'Stop the diet. Eat 2,000 calories a day to keep your new weight.' },
    ])
    expect(stallOptions(2000, 2000)).toEqual([])
  })

  it('5. during a cut, the weekly check never raises calories on its own', () => {
    // Even when the learned burn is much higher than planned.
    const dayKcal = new Map(Array.from({ length: 21 }, (_, k) => [day(k), 1600] as const))
    for (const perWeek of [-1, -0.5, -0.2, 0, 0.2]) {
      for (const currentKcal of [1200, 1500, 1800]) {
        const c = weeklyCheck({ ...atFloor, burn: 2000, currentKcal, goalKcal: 1500, weighIns: weighIns(perWeek), dayKcal })
        if (c && c.kind !== 'back') expect(c.kcal).toBeLessThanOrEqual(currentKcal)
      }
    }
  })
})
