import { describe, expect, it } from 'vitest'
import { MUSCLE_NAMES } from '../training/exercises'
import { supersetWarning } from './superset'

describe('superset of the same muscle (T-181)', () => {
  it('1. two exercises for the same main muscle get a warning that names a better pair', () => {
    expect(supersetWarning('chest', 'chest', MUSCLE_NAMES)).toBe("Both work your chest. You'll lift less on the second one. Pair opposite muscles instead, like chest and back.")
    expect(supersetWarning('biceps', 'biceps', MUSCLE_NAMES)).toMatch(/like biceps and triceps\.$/)
    expect(supersetWarning('calves', 'calves', MUSCLE_NAMES)).toBe("Both work your calves. You'll lift less on the second one. Pair opposite muscles instead.")
  })

  it('2. opposite or different muscles get no warning', () => {
    expect(supersetWarning('chest', 'back', MUSCLE_NAMES)).toBeNull()
    expect(supersetWarning('biceps', 'triceps', MUSCLE_NAMES)).toBeNull()
  })
})
