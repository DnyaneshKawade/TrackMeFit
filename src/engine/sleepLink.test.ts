import { describe, expect, it } from 'vitest'
import type { WeekScores } from './coach'
import { sleepLink } from './sleepLink'

// Spec T-270: link poor sleep to hunger from the person's own weekly checks.

const w = (sleep: number, hunger: number | null, diet = 3): WeekScores =>
  ({ energy: 3, sleep, mood: 3, diet, training: 3, hunger }) as WeekScores

describe('sleep and hunger (T-270)', () => {
  it('1. hungrier weeks after poor sleep are pointed out, with what it is based on', () => {
    const link = sleepLink([w(2, 2), w(4, 4), w(1, 2), w(5, 4), w(3, 3)])
    expect(link).toEqual({
      what: 'hunger',
      text: 'In weeks you sleep badly, you feel hungrier.',
      tip: 'Poor sleep makes hunger stronger. A good night can make eating less easier.',
      basis: 'From 2 weeks of poor sleep and 2 of good sleep.',
    })
  })

  it('2. with no hunger answers, a harder food plan is pointed out instead', () => {
    expect(sleepLink([w(2, null, 2), w(4, null, 4), w(1, null, 2), w(5, null, 4)])!.what).toBe('plan')
  })

  it('3. nothing is said with too few weeks or no real gap', () => {
    expect(sleepLink([w(2, 2), w(4, 4), w(5, 4)])).toBeNull()
    expect(sleepLink([w(2, 4), w(4, 4), w(1, 4), w(5, 4)])).toBeNull()
  })

  it('4. only the last 12 weeks count', () => {
    const old = [w(2, 1), w(4, 5), w(1, 1), w(5, 5)]
    expect(sleepLink([...Array.from({ length: 12 }, () => w(3, 3)), ...old])).toBeNull()
  })
})
