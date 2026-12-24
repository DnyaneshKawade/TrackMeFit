import { describe, expect, it } from 'vitest'
import { weightJump } from './weightJump'

// Spec T-271: explain a sudden jump on the scale, with periods for women.

const days = (kgs: number[]) => kgs.map((kg, i) => ({ date: `2027-01-${String(i + 1).padStart(2, '0')}`, kg }))
const TODAY = '2027-01-05'

describe('weight jump (T-271)', () => {
  it('1. a jump of 1 kg or more over the average is explained as water', () => {
    const note = weightJump(days([70, 70.1, 69.9, 70, 71.5]), TODAY, 'male', 30)!
    expect(note.title).toBe("Up 1.5 kg today? Don't worry.")
    expect(note.lines[0]).toBe('Fat does not build up this fast. It is mostly water.')
    expect(note.lines.some((l) => l.includes('period'))).toBe(false)
    expect(note.lines[note.lines.length - 1]).toMatch(/^Your average moved only 0\.\d kg\. Go by the average\.$/)
  })

  it('2. women up to 52 also read about periods; older women do not', () => {
    const w = days([60, 60.1, 59.9, 60, 61.2])
    expect(weightJump(w, TODAY, 'female', 28)!.lines.some((l) => l.includes('period'))).toBe(true)
    expect(weightJump(w, TODAY, 'female', null)!.lines.some((l) => l.includes('period'))).toBe(true)
    expect(weightJump(w, TODAY, 'female', 60)!.lines.some((l) => l.includes('period'))).toBe(false)
  })

  it('3. no note for a small change, an old weigh-in or too few weigh-ins', () => {
    expect(weightJump(days([70, 70.1, 69.9, 70, 70.6]), TODAY, 'male', 30)).toBeNull()
    expect(weightJump(days([70, 70.1, 69.9, 70, 71.5]), '2027-01-06', 'male', 30)).toBeNull()
    expect(weightJump(days([70, 71.5]), '2027-01-02', 'male', 30)).toBeNull()
  })
})
