// "How do you feel today?" (spec T-082m).
import { describe, expect, it } from 'vitest'
import { feelNote, setsToday, toFeel } from './readiness'

describe('readiness (T-082m)', () => {
  it('1. tired takes one set off, never below one; good and OK keep the plan', () => {
    expect(setsToday(3, 'tired')).toBe(2)
    expect(setsToday(1, 'tired')).toBe(1)
    expect(setsToday(3, 'good')).toBe(3)
    expect(setsToday(3, 'ok')).toBe(3)
    expect(setsToday(3, null)).toBe(3)
  })

  it('2. every answer has a plain reason, and only known answers are read back', () => {
    expect(feelNote('tired')).toBe('Tired today, so one set less on each exercise. Weights stay the same.')
    expect(feelNote('good')).toBe('Good to go. Train as planned.')
    expect(toFeel('tired')).toBe('tired')
    expect(toFeel('sleepy')).toBeNull()
  })
})
