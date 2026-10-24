// The "reps left" check (spec T-082k).
import { describe, expect, it } from 'vitest'
import { repOutCheck, repOutDue } from './repOut'

const due = { week: 2, deload: false, isolation: true, firstForMuscle: true, doneThisBlock: false }

describe('reps left check (T-082k)', () => {
  it('1. is due once a block, from week 2, on the first one-joint move per muscle', () => {
    expect(repOutDue(due)).toBe(true)
    expect(repOutDue({ ...due, week: 1 })).toBe(false)
    expect(repOutDue({ ...due, deload: true })).toBe(false)
    expect(repOutDue({ ...due, isolation: false })).toBe(false) // never squats or heavy presses
    expect(repOutDue({ ...due, firstForMuscle: false })).toBe(false)
    expect(repOutDue({ ...due, doneThisBlock: true })).toBe(false)
  })

  it('2. 3 or more reps above the guess means try closer to failure', () => {
    // 12 reps with 2 left guessed 14; 17 done is 3 more.
    expect(repOutCheck({ repsOut: 17, repsBefore: 12, rirBefore: 2 })).toEqual({ gap: 3, why: 'You had more left than you thought. Try a little closer to failure.' })
    expect(repOutCheck({ repsOut: 15, repsBefore: 12, rirBefore: 2 })).toEqual({ gap: 1, why: 'Good guess. Your reps left were about right.' })
    expect(repOutCheck({ repsOut: 11, repsBefore: 12, rirBefore: 2 }).why).toBe('Good guess. Your reps left were about right.')
  })
})
