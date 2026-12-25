import { describe, expect, it } from 'vitest'
import { CARDIO } from './cardio'
import { allExercises } from './exercises'
import { matchExercises } from './importWorkouts'
import { preferBarbell, readPlanText } from './textPlan'

// Spec T-288: text to plan.

const match = preferBarbell((names: string[]) => matchExercises(names, allExercises(), CARDIO))

describe('text to plan (T-288)', () => {
  it('1. reads days and exercises in common ways of writing them', () => {
    const r = readPlanText(
      `Day 1 - Push
1. Bench press 4x8
- Incline dumbbell press 3 x 10-12
Overhead press 3*10

Legs:
Squat 4 sets of 6 reps
Leg press 3x12`,
      match,
    )
    expect(r.days.map((d) => d.name)).toEqual(['Day 1 - Push', 'Legs'])
    expect(r.days[0].exercises.map((e) => [e.sets, e.repMin, e.repMax])).toEqual([[4, 8, 8], [3, 10, 12], [3, 10, 10]])
    expect(r.days[1].exercises.map((e) => [e.sets, e.repMin, e.repMax])).toEqual([[4, 6, 6], [3, 12, 12]])
    expect(r.unknown).toEqual([])
    expect(r.reason).toBe('Found 2 days and 5 exercises.')
  })
  it('2. reads a day and its exercises on one line', () => {
    const r = readPlanText('Push day: bench press 4x8, overhead press 3x10', match)
    expect(r.days).toHaveLength(1)
    expect(r.days[0].name).toBe('Push day')
    expect(r.days[0].exercises).toHaveLength(2)
  })
  it('3. lists names it can not find, and keeps numbers in range', () => {
    const r = readPlanText('Squat 40x500\nZorbo twist 3x10', match)
    expect(r.days[0].name).toBe('Day 1')
    expect(r.days[0].exercises).toEqual([expect.objectContaining({ sets: 10, repMin: 100, repMax: 100 })])
    expect(r.unknown).toEqual(['Zorbo twist'])
    expect(r.reason).toBe('Found 1 day and 1 exercise. Add 1 by hand.')
    expect(readPlanText('just some words', match).reason).toBe('Nothing found. Write each exercise like: Bench press 4x8.')
  })
})
