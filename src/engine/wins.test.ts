import { describe, expect, it } from 'vitest'
import { earnedWins, winToShow, type WinInput } from './wins'

const TODAY = '2026-10-25' // a Sunday
const MONDAY = '2026-10-19'
const day = (back: number) => new Date(Date.parse(TODAY + 'T00:00:00Z') - back * 86_400_000).toISOString().slice(0, 10)
const base: WinInput = { today: TODAY, weekStart: MONDAY, firstFoodOn: '2026-09-01', weekProtein: new Map(), proteinTarget: null, workouts: null, weighIns: [], goal: null }
const ids = (i: Partial<WinInput>) => earnedWins({ ...base, ...i }).map((w) => w.id)
const week = (days: number, g = 100) => new Map(Array.from({ length: days }, (_, k) => [day(6 - k), g] as [string, number]))

describe('small wins (T-148)', () => {
  it('1. the first meal and the first workout, each once', () => {
    expect(earnedWins({ ...base, firstFoodOn: TODAY })).toEqual([{ id: 'first-meal', message: 'Your first meal is logged. Small steps add up. 🎉' }])
    expect(ids({ firstFoodOn: day(1) })).toEqual([])
    expect(earnedWins({ ...base, workouts: 1 })[0].message).toBe('Your first workout is done. The first one is the hardest. 🎉')
    expect(ids({ workouts: 2 })).toEqual([])
  })

  it('2. 10 and 25 workouts, only just after the count is reached', () => {
    expect(ids({ workouts: 10 })).toEqual(['workouts-10'])
    expect(ids({ workouts: 12 })).toEqual(['workouts-10'])
    expect(ids({ workouts: 13 })).toEqual([])
    expect(earnedWins({ ...base, workouts: 25 })[0].message).toBe('25 workouts done. This is a real habit now. 🎉')
    expect(ids({ workouts: 40 })).toEqual([])
  })

  it('3. a full week of logging, and protein on 5 days, once per week', () => {
    expect(ids({ weekProtein: week(6) })).toEqual([])
    expect(earnedWins({ ...base, weekProtein: week(7) })[0]).toEqual({ id: `full-week-${MONDAY}`, message: 'You logged food every day this week. Well done. 🎉' })
    const p = earnedWins({ ...base, weekProtein: week(5, 92), proteinTarget: 100 })
    expect(p).toEqual([{ id: `protein-${MONDAY}`, message: 'You reached your protein goal 5 days this week. 🎉' }])
    expect(ids({ weekProtein: week(5, 85), proteinTarget: 100 })).toEqual([])
    expect(ids({ weekProtein: week(4, 120), proteinTarget: 100 })).toEqual([])
  })

  it('4. every 2 kg toward the goal, from the average weight', () => {
    const weighIns = (kgs: number[]) => kgs.map((kg, k) => ({ date: day(kgs.length - 1 - k), kg }))
    const steady = Array.from({ length: 60 }, (_, k) => 80 - k * 0.1) // about 5.9 kg down, the average lags behind
    const lost = earnedWins({ ...base, goal: 'lose', weighIns: weighIns(steady) })
    expect(lost.map((w) => w.id)).toEqual(['kg-lose-4'])
    expect(lost[0].message).toBe('You have lost 4 kg since you started. 🎉')
    // One light morning is not a win.
    expect(ids({ goal: 'lose', weighIns: weighIns([80, 80, 80, 77.5]) })).toEqual([])
    // Gaining when the goal is to lose is not a win; no goal, no weight win.
    expect(ids({ goal: 'lose', weighIns: weighIns(steady.map((k) => 160 - k)) })).toEqual([])
    expect(earnedWins({ ...base, goal: 'gain', weighIns: weighIns(steady.map((k) => 160 - k)) })[0].message).toBe('You have gained 4 kg since you started. 🎉')
    expect(ids({ goal: null, weighIns: weighIns(steady) })).toEqual([])
  })

  it('5. bigger wins come first, and a seen win never shows again', () => {
    const all = earnedWins({ ...base, firstFoodOn: TODAY, workouts: 1, weekProtein: week(7) })
    expect(all.map((w) => w.id)).toEqual([`full-week-${MONDAY}`, 'first-workout', 'first-meal'])
    expect(winToShow(all, new Set([`full-week-${MONDAY}`]))?.id).toBe('first-workout')
    expect(winToShow(all, new Set(all.map((w) => w.id)))).toBeNull()
  })
})
