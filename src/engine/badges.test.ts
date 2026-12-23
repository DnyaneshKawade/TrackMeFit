// Spec T-217: badges you keep.
import { describe, expect, it } from 'vitest'
import { BADGES, earnedBadges, hasFullWeek, kgTowardGoal, shelf, type BadgeInput } from './badges'

const base: BadgeInput = { foodStarted: false, fullWeek: false, workouts: 0, weighIns: [], goal: null, challengeWon: false }

describe('badges (T-217)', () => {
  it('1. every badge has a unique id, a name and a line on how to earn it', () => {
    expect(new Set(BADGES.map((b) => b.id)).size).toBe(BADGES.length)
    for (const b of BADGES) expect(b.how.endsWith('.')).toBe(true)
  })

  it('2. nothing done means no badges', () => {
    expect(earnedBadges(base).size).toBe(0)
  })

  it('3. workout counts give every badge up to the count', () => {
    expect([...earnedBadges({ ...base, workouts: 27 })]).toEqual(['first-workout', 'workouts-10', 'workouts-25'])
  })

  it('4. food, weigh-ins and a won challenge each give a badge', () => {
    const weighIns = Array.from({ length: 10 }, (_, i) => ({ date: `2026-12-${String(i + 1).padStart(2, '0')}`, kg: 70 }))
    expect([...earnedBadges({ ...base, foodStarted: true, fullWeek: true, weighIns, challengeWon: true })]).toEqual(['first-meal', 'full-week', 'weigh-ins-10', 'challenge-won'])
  })

  it('5. kg badges follow the average weight toward the goal, not the other way', () => {
    const weighIns = Array.from({ length: 30 }, (_, i) => ({ date: new Date(Date.UTC(2026, 9, 1 + i)).toISOString().slice(0, 10), kg: 80 - i * 0.25 }))
    expect(kgTowardGoal(weighIns, 'lose')).toBeGreaterThan(5)
    expect(earnedBadges({ ...base, weighIns, goal: 'lose' }).has('kg-5')).toBe(true)
    expect(earnedBadges({ ...base, weighIns, goal: 'gain' }).has('kg-2')).toBe(false)
  })

  it('6. a full week is Monday to Sunday with food every day', () => {
    // 21 Dec 2026 is a Monday.
    const week = ['21', '22', '23', '24', '25', '26', '27'].map((d) => `2026-12-${d}`)
    expect(hasFullWeek(week)).toBe(true)
    expect(hasFullWeek(['2026-12-20', ...week.slice(0, 6)])).toBe(false)
  })

  it('7. the shelf puts earned badges first', () => {
    const s = shelf(new Set(['challenge-won', 'first-meal']))
    expect(s.slice(0, 2).map((b) => b.badge.id)).toEqual(['first-meal', 'challenge-won'])
    expect(s.filter((b) => b.earned)).toHaveLength(2)
    expect(s).toHaveLength(BADGES.length)
  })
})
