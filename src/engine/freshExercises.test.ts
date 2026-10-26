import { describe, expect, it } from 'vitest'
import { freshPicks, type ExerciseBlock } from './freshExercises'

const ex = (id: string, firstBest: number, lastBest: number, sessions = 6): ExerciseBlock => ({ id, name: id, sessions, firstBest, lastBest })

describe('fresh exercises at a new block (T-046a)', () => {
  it('4. picks exercises with no gains this block, the least gain first', () => {
    const picks = freshPicks([ex('bench', 100, 110), ex('row', 80, 80.5), ex('curl', 30, 28), ex('squat', 120, 130), ex('press', 50, 55), ex('fly', 40, 44)])
    expect(picks).toEqual([
      { id: 'curl', reason: 'No gains on curl this block. A new exercise can help you grow again.' },
      { id: 'row', reason: 'No gains on row this block. A new exercise can help you grow again.' },
    ])
  })

  it('5. changes a third at most, and never on too few workouts', () => {
    expect(freshPicks([ex('a', 100, 90), ex('b', 100, 95), ex('c', 100, 99)]).map((p) => p.id)).toEqual(['a'])
    expect(freshPicks([ex('a', 100, 90, 3), ex('b', 0, 0)])).toEqual([])
  })
})
