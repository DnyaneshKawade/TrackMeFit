// Measure our own set rules (spec T-178): every set decision names its rule.
import { describe, expect, it } from 'vitest'
import { LANDMARKS, nextWeekSets, type MuscleFeedback } from './training'

const f = (over: Partial<MuscleFeedback>): MuscleFeedback => ({ performance: 'same', recovery: 'onTime', effort: 'right', pain: false, downStreak: 0, ...over })
const rule = (over: Partial<MuscleFeedback>, current = 12, priority: 'grow' | 'keep' = 'grow') => nextWeekSets(current, f(over), LANDMARKS.chest, priority).rule

describe('set rules (T-178)', () => {
  it('1. each branch of the set table names its rule', () => {
    expect(rule({ pain: true })).toBe('pain')
    expect(rule({ performance: 'down', downStreak: 2 })).toBe('weakerTwice')
    expect(rule({ performance: 'down', downStreak: 1 })).toBe('weakerOnce')
    expect(rule({ recovery: 'stillSore', stillSoreTimes: 2 })).toBe('stillSoreTwice')
    expect(rule({ recovery: 'stillSore' })).toBe('stillSore')
    expect(rule({ effort: 'hard' })).toBe('hard')
    expect(rule({ performance: 'up', recovery: 'healedEarly' })).toBe('strongerEarly')
    expect(rule({})).toBe('sameOnTime')
    expect(rule({ recovery: null })).toBe('noSoreAnswer')
    expect(rule({ recovery: 'healedEarly' })).toBe('healing')
  })
  it('2. Keep and the top of the range name their own rule', () => {
    expect(rule({ recovery: 'healedEarly' }, 12, 'keep')).toBe('keep')
    expect(rule({ recovery: 'healedEarly' }, LANDMARKS.chest.mavHigh)).toBe('atTop')
  })
})
