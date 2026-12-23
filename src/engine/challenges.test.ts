// Spec T-216: challenges.
import { describe, expect, it } from 'vitest'
import { CHALLENGES, challengeById, endOf, progressOf, type ChallengeData } from './challenges'

const data = (p: Partial<ChallengeData> = {}): ChallengeData => ({ foodDays: new Set(), workoutDates: [], weighInDays: new Set(), ...p })
const get = (id: string) => challengeById.get(id)!

describe('challenges (T-216)', () => {
  it('1. every challenge has a unique id, a target and a short line', () => {
    expect(new Set(CHALLENGES.map((c) => c.id)).size).toBe(CHALLENGES.length)
    for (const c of CHALLENGES) {
      expect(c.target).toBeGreaterThan(0)
      expect(c.days).toBeGreaterThanOrEqual(7)
      expect(c.what.length).toBeGreaterThan(0)
    }
  })

  it('2. food days count only days inside the challenge', () => {
    const c = get('food-7')
    expect(endOf(c, '2026-12-01')).toBe('2026-12-07')
    const p = progressOf(c, '2026-12-01', '2026-12-04', data({ foodDays: new Set(['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-04', '2026-12-09']) }))
    expect(p).toMatchObject({ done: 3, target: 7, daysLeft: 3, state: 'going' })
    expect(p.reason).toBe('4 more days to go, with 3 days left.')
  })

  it('3. reaching the target wins, and the count stops at the target', () => {
    const c = get('weigh-8')
    const days = new Set(Array.from({ length: 10 }, (_, i) => `2026-12-${String(i + 1).padStart(2, '0')}`))
    const p = progressOf(c, '2026-12-01', '2026-12-10', data({ weighInDays: days }))
    expect(p).toMatchObject({ done: 8, state: 'won', reason: 'You reached 8. Challenge done!' })
  })

  it('4. after the last day it has ended, with what was reached', () => {
    const p = progressOf(get('workouts-12'), '2026-11-01', '2026-12-05', data({ workoutDates: ['2026-11-02', '2026-11-02', '2026-11-30', '2026-12-01'] }))
    expect(p).toMatchObject({ done: 3, daysLeft: 0, state: 'ended', reason: 'It ended at 3 of 12. You can start it again.' })
  })

  it('5. two workouts on one day both count', () => {
    expect(progressOf(get('workouts-12'), '2026-12-01', '2026-12-02', data({ workoutDates: ['2026-12-01', '2026-12-01'] })).done).toBe(2)
  })

  it('6. workout weeks count 7-day blocks from the start with 3 or more workouts', () => {
    const c = get('three-a-week')
    const workoutDates = ['2026-12-01', '2026-12-03', '2026-12-07', /* week 2 */ '2026-12-08', '2026-12-09', /* week 3 */ '2026-12-15', '2026-12-16', '2026-12-17']
    const p = progressOf(c, '2026-12-01', '2026-12-20', data({ workoutDates }))
    expect(p.done).toBe(2)
    expect(p.reason).toBe('2 more weeks to go, with 8 days left.')
  })

  it('7. on the last day the reason says so', () => {
    expect(progressOf(get('food-7'), '2026-12-01', '2026-12-07', data({ foodDays: new Set(['2026-12-01']) })).reason).toBe('Last day. 6 more days to go.')
  })
})
