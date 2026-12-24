import { describe, expect, it } from 'vitest'
import { nextUp, type NextInput } from './nextUp'
import type { Meal } from '../log/types'

// Spec T-267: one "Next up" card that changes through the day.

const base = (o: Partial<Omit<NextInput, 'logged'>> & { logged?: Meal[] } = {}): NextInput => ({
  hour: 8, usual: {}, workout: null, workoutName: null, weighedIn: false, weighs: false, ...o, logged: new Set(o.logged ?? []),
} as NextInput)

describe('next up (T-267)', () => {
  it('1. morning asks for a weigh-in only from people who weigh in, then breakfast', () => {
    expect(nextUp(base({ weighs: true })).kind).toBe('weigh')
    expect(nextUp(base({ weighs: true, hour: 12, logged: ['breakfast'] })).kind).toBe('meal')
    expect(nextUp(base())).toMatchObject({ kind: 'meal', meal: 'breakfast', title: 'Add breakfast' })
  })

  it('2. a usual meal is offered by name at its time', () => {
    expect(nextUp(base({ hour: 13, logged: ['breakfast'], usual: { lunch: 'Roti, dal' } }))).toMatchObject({ kind: 'meal', meal: 'lunch', title: 'Your usual lunch?', reason: 'Roti, dal' })
  })

  it('3. the workout comes in the evening, before dinner time', () => {
    expect(nextUp(base({ hour: 17, logged: ['breakfast', 'lunch'], workout: 'todo', workoutName: 'Upper A' }))).toMatchObject({ kind: 'workout', title: 'Workout: Upper A' })
    // After 7 pm dinner comes first.
    expect(nextUp(base({ hour: 20, logged: ['breakfast', 'lunch'], workout: 'todo' })).meal).toBe('dinner')
  })

  it('4. a missed meal is offered after the current one, and a full day says so', () => {
    expect(nextUp(base({ hour: 14, logged: ['lunch'] }))).toMatchObject({ meal: 'breakfast', reason: 'If you had it, add it now.' })
    expect(nextUp(base({ hour: 9, logged: ['breakfast'], usual: { lunch: 'Rice, dal' } }))).toMatchObject({ kind: 'done', reason: 'Next: lunch, your usual Rice, dal.' })
    expect(nextUp(base({ hour: 21, logged: ['breakfast', 'lunch', 'dinner'] }))).toMatchObject({ kind: 'done', reason: 'Every meal is in. Well done!' })
  })
})
