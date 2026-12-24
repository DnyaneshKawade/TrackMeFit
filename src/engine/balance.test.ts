import { describe, expect, it } from 'vitest'
import { balancedKcal, balanceOffer } from './balance'

// Spec T-269: balance a big day over the next two.

describe('balance a big day (T-269)', () => {
  it('1. a big day is spread over the next 2 days, a little each day', () => {
    expect(balanceOffer(2500, 1800, 1200)).toEqual({
      less: 250,
      over: 700,
      title: 'Yesterday was 700 calories over',
      reason: "That's fine. Eat 250 less today and tomorrow to balance it.",
    })
    // Each day goes down by at most 15% of the target.
    expect(balanceOffer(4000, 1800, 1200)!.less).toBe(250)
  })

  it('2. a small overshoot gets no offer, and the floor is never crossed', () => {
    expect(balanceOffer(2000, 1800, 1200)).toBeNull()
    expect(balanceOffer(2300, 1800, 1200)).not.toBeNull()
    expect(balanceOffer(2400, 1550, 1500)).toBeNull()
  })

  it('3. an accepted balance lowers today and tomorrow only', () => {
    const acc = { from: '2027-01-10', less: 250 }
    expect(balancedKcal(1800, '2027-01-10', acc)).toBe(1550)
    expect(balancedKcal(1800, '2027-01-11', acc)).toBe(1550)
    expect(balancedKcal(1800, '2027-01-12', acc)).toBe(1800)
    expect(balancedKcal(1800, '2027-01-09', acc)).toBe(1800)
    expect(balancedKcal(1800, '2027-01-10', null)).toBe(1800)
  })
})
