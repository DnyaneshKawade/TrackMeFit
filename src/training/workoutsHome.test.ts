// Spec T-284: the This week tile counts workouts since Monday.
import { describe, expect, it } from 'vitest'
import { doneThisWeek } from './workoutsHome'

const w = (performedOn: string, skipped = false) => ({ id: performedOn + skipped, performedOn, name: 'Push', exerciseIds: [], ...(skipped ? { skipped: {} } : {}) })

describe('doneThisWeek (T-284)', () => {
  it('counts workouts from Monday to today', () => {
    // 2026-12-24 is a Thursday; Monday is 2026-12-21.
    expect(doneThisWeek([w('2026-12-20'), w('2026-12-21'), w('2026-12-23')], '2026-12-24')).toBe(2)
  })
  it('leaves out skipped days', () => {
    expect(doneThisWeek([w('2026-12-22', true), w('2026-12-23')], '2026-12-24')).toBe(1)
  })
})
