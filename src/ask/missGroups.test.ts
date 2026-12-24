// Spec T-245: grouping Ask questions with no answer.
import { describe, expect, it } from 'vitest'
import { groupMisses } from './missGroups'

describe('unanswered question groups (T-245)', () => {
  it('1. same match words make one group; most asked first, then newest', () => {
    const groups = groupMisses([
      { id: 1, question: 'is ashwagandha good for muscle', askedOn: '2026-12-20' },
      { id: 2, question: 'Ashwagandha good for muscles?', askedOn: '2026-12-22' },
      { id: 3, question: 'how much sodium per day', askedOn: '2026-12-23' },
      { id: 4, question: 'is ashwagandha good for muscle', askedOn: '2026-12-22' },
      { id: 5, question: 'the and is', askedOn: '2026-12-21' },
      { id: 6, question: 'ghee in black coffee', askedOn: '2026-12-21' },
    ])
    expect(groups.map((g) => [g.question, g.count, g.lastAsked, [...g.ids].sort()])).toEqual([
      ['is ashwagandha good for muscle', 3, '2026-12-22', [1, 2, 4]],
      ['how much sodium per day', 1, '2026-12-23', [3]],
      ['the and is', 1, '2026-12-21', [5]],
      ['ghee in black coffee', 1, '2026-12-21', [6]],
    ])
  })
})
