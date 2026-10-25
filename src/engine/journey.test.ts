// Spec T-159: the journey stage, from Start to Goal.
import { describe, expect, it } from 'vitest'
import { journeyStage } from './journey'

const T = '2026-10-25'
const day = (n: number) => new Date(Date.parse(T) - n * 86_400_000).toISOString().slice(0, 10)
const base = { today: T, firstFoodOn: null, learnedBurn: null, goal: 'lose' as const, targetKg: 70, weighIns: [] }

describe('journey stage (T-159)', () => {
  it('1. starts at Start, and moves to Learning your body after the first week', () => {
    expect(journeyStage(base).stage).toBe(0)
    expect(journeyStage({ ...base, firstFoodOn: day(6) }).stage).toBe(0)
    const learning = journeyStage({ ...base, firstFoodOn: day(7) })
    expect(learning.stage).toBe(1)
    expect(learning.reason).toMatch(/learning how much you burn/)
  })

  it('2. moves to Steady progress when the burn is learned', () => {
    const j = journeyStage({ ...base, firstFoodOn: day(30), learnedBurn: 2150 })
    expect(j).toEqual({ stage: 2, reason: 'We know how much you burn. Your plan fits your body now.' })
  })

  it('3. reaches Goal on the average weight, not one light morning', () => {
    const near = Array.from({ length: 20 }, (_, k) => ({ date: day(19 - k), kg: 71 }))
    expect(journeyStage({ ...base, learnedBurn: 2150, weighIns: [...near.slice(0, -1), { date: T, kg: 69.5 }] }).stage).toBe(2)
    const there = near.map((w) => ({ ...w, kg: 69.8 }))
    expect(journeyStage({ ...base, learnedBurn: 2150, weighIns: there }).stage).toBe(3)
    expect(journeyStage({ ...base, goal: 'gain', targetKg: 69, weighIns: there }).stage).toBe(3)
    expect(journeyStage({ ...base, goal: 'maintain', targetKg: 75, weighIns: there }).stage).toBe(0)
  })
})
