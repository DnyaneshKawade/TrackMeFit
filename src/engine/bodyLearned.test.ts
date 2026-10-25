// Spec T-150: "We now know your body".
import { describe, expect, it } from 'vitest'
import { learnBurn } from './steps'
import { earnedWins } from './wins'
import { bodyLearned } from '../profile/goal'
import { EMPTY_PROFILE, type ProfileInfo } from '../profile/types'
import { shiftDate } from '../log/types'

const TODAY = '2026-10-25'
const weighIns = (days: number, perDay: number) => Array.from({ length: days }, (_, k) => ({ date: shiftDate(TODAY, k - days + 1), kg: 80 + k * perDay }))
const food = (days: number, kcal: number) => new Map(Array.from({ length: days }, (_, k) => [shiftDate(TODAY, -k), kcal] as [string, number]))
const asha: ProfileInfo = { ...EMPTY_PROFILE, sex: 'female', birthDate: '1995-06-15', heightCm: 160, activity: 'desk', trainingDays: 3, experience: 'beginner', equipment: 'gym', goal: 'maintain', dietPref: 'veg' }

describe('T-150 we now know your body', () => {
  it('1. learns the burn only after 3 weeks of weight and 14 days of food', () => {
    // Steady weight on 2,000 calories a day: the real burn is about 2,000.
    expect(learnBurn(1800, weighIns(28, 0), food(21, 2000), TODAY)).toBe(1900)
    expect(learnBurn(1800, weighIns(14, 0), food(21, 2000), TODAY)).toBeNull()
    expect(learnBurn(1800, weighIns(28, 0), food(10, 2000), TODAY)).toBeNull()
  })

  it('2. uses the setup answers for the first guess, and needs them', () => {
    const burn = bodyLearned(asha, 80, TODAY, weighIns(28, 0), food(21, 2000))
    expect(burn).toBeGreaterThan(1500)
    expect(bodyLearned({ ...asha, heightCm: null }, 80, TODAY, weighIns(28, 0), food(21, 2000))).toBeNull()
    expect(bodyLearned(asha, 80, TODAY, weighIns(5, 0), food(21, 2000))).toBeNull()
  })

  it('3. a win shows the burn once it is learned, before smaller wins', () => {
    const base = { today: TODAY, weekStart: '2026-10-19', firstFoodOn: TODAY, weekProtein: new Map(), proteinTarget: null, workouts: null, weighIns: [], goal: null }
    const wins = earnedWins({ ...base, learnedBurn: 2150 })
    expect(wins[0]).toEqual({ id: 'body-learned', message: 'We now know your body. You burn about 2,150 calories a day. 🎉' })
    expect(earnedWins({ ...base, learnedBurn: null }).map((w) => w.id)).toEqual(['first-meal'])
  })
})
