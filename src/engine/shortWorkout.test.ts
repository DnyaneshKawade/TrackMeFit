import { describe, expect, it } from 'vitest'
import { shortDay } from './shortWorkout'

const day = (n: number, sets = 3) => Array.from({ length: n }, (_, i) => ({ exerciseId: `e${i}`, sets }))

describe('only 30 minutes today (T-231)', () => {
  it('1. keeps the first exercises at 2 sets each, within 12 sets', () => {
    const s = shortDay(day(8))
    expect([...s.kept]).toEqual([['e0', 2], ['e1', 2], ['e2', 2], ['e3', 2], ['e4', 2], ['e5', 2]])
    expect(s.dropped).toEqual(['e6', 'e7'])
    expect(s.note).toBe('Only 30 minutes: main exercises first, 2 hard sets each. 2 more exercises wait for next time.')
  })
  it('2. a one-set exercise stays at one set; a short day drops nothing', () => {
    const s = shortDay([{ exerciseId: 'a', sets: 1 }, { exerciseId: 'b', sets: 4 }])
    expect([...s.kept]).toEqual([['a', 1], ['b', 2]])
    expect(s.dropped).toEqual([])
    expect(s.note).not.toMatch(/wait/)
  })
  it('3. one exercise always stays', () => {
    expect([...shortDay([{ exerciseId: 'a', sets: 5 }], 2).kept]).toEqual([['a', 2]])
  })
})
