// Days since each muscle was trained (spec T-176).
import { describe, expect, it } from 'vitest'
import { daysSinceTrained, lastTrainedText } from './lastTrained'
import type { Muscle } from './training'

const primary: Record<string, Muscle> = { bench: 'chest', row: 'back', curl: 'biceps' }

describe('days since trained (T-176)', () => {
  it('1. counts days from the latest workout per main muscle, leaving out skips and today', () => {
    const m = daysSinceTrained(
      [
        { performedOn: '2026-10-20', exerciseIds: ['bench', 'row'] },
        { performedOn: '2026-10-25', exerciseIds: ['bench'] },
        { performedOn: '2026-10-26', exerciseIds: ['curl'], skipped: {} },
        { performedOn: '2026-10-28', exerciseIds: ['curl'] },
      ],
      (id) => primary[id],
      '2026-10-28',
    )
    expect(m.get('chest')).toBe(3)
    expect(m.get('back')).toBe(8)
    expect(m.has('biceps')).toBe(false)
  })

  it('2. says it in plain words', () => {
    expect(lastTrainedText('chest', 1, 14)).toBe('You trained chest yesterday. It may still be tired.')
    expect(lastTrainedText('chest', 2, 14)).toBe('You trained chest 2 days ago.')
    expect(lastTrainedText('chest', 4, 14)).toBe('You trained chest 4 days ago. It should be rested.')
    expect(lastTrainedText('chest', undefined, 14)).toBe('You haven’t trained chest in the last 14 days. It is well rested.')
  })
})
