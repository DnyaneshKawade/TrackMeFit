import { describe, expect, it } from 'vitest'
import { resultText } from './resultCard'

// Spec T-292: shareable result card.

describe('result text (T-292)', () => {
  it('4. writes the result from the first and latest weigh-in, with no name', () => {
    expect(resultText([{ date: '2026-10-01', kg: 82 }, { date: '2026-12-10', kg: 75.8 }], 30)).toEqual({
      text: 'Down 6.2 kg in 10 weeks with my Track Me Fit coach. 30 workouts done.',
      reason: 'From the first and latest weigh-in. No name or photo.',
    })
    expect(resultText([{ date: '2026-12-10', kg: 60 }, { date: '2026-10-01', kg: 55 }])?.text).toBe('Up 5 kg in 10 weeks with my Track Me Fit coach.')
  })
  it('5. shares nothing when the change is too small or there is one weigh-in', () => {
    expect(resultText([{ date: '2026-10-01', kg: 82 }])).toBeNull()
    expect(resultText([{ date: '2026-10-01', kg: 82 }, { date: '2026-10-20', kg: 81.5 }])).toBeNull()
  })
})
