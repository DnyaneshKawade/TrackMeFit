// Spec T-284: the Progress ring.
import { describe, expect, it } from 'vitest'
import { goalRing } from './goalRing'

const w = (date: string, kg: number) => ({ date, kg })

describe('goalRing (T-284)', () => {
  it('shows kg to go and the share done, with a reason', () => {
    const g = goalRing([w('2026-12-20', 68.4), w('2026-10-01', 72), w('2026-11-01', 70)], 64.8)!
    expect(g).toMatchObject({ latestKg: 68.4, startedKg: 72, goalKg: 64.8, toGoKg: 3.6 })
    expect(g.done).toBeCloseTo(0.5, 2)
    expect(g.reason).toBe('3.6 kg to go from your latest weigh-in.')
  })
  it('never goes below zero when weight moves away from the goal', () => {
    expect(goalRing([w('2026-10-01', 70), w('2026-12-01', 72)], 65)!.done).toBe(0)
  })
  it('works for gaining weight too', () => {
    expect(goalRing([w('2026-10-01', 50), w('2026-12-01', 52)], 54)!.done).toBeCloseTo(0.5, 2)
  })
  it('asks for a goal when there is none', () => {
    expect(goalRing([w('2026-10-01', 70)], null)).toMatchObject({ toGoKg: null, done: 0, reason: 'Set a goal weight to see how far you have to go.' })
  })
  it('is empty with no weigh-ins', () => {
    expect(goalRing([], 60)).toBeNull()
  })
})
