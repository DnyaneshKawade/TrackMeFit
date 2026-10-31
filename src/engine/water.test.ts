// Spec T-144: water glasses against a goal.
import { describe, expect, it } from 'vitest'
import { clampGlasses, clampGoal, waterLine } from './water'

describe('water (T-144)', () => {
  it('1. counts glasses against the goal, with how much that is', () => {
    expect(waterLine({ glasses: 3, goal: 8, limitFluids: false })).toEqual({
      line: '3 of 8 glasses.',
      reason: '8 glasses is about 2 litres. Drink a little more on hot days and when you train.',
      done: false,
    })
    expect(waterLine({ glasses: 10, goal: 10, limitFluids: false })).toMatchObject({ line: '10 of 10 glasses. Well done.', done: true })
    expect(waterLine({ glasses: 0, goal: 6, limitFluids: false }).reason).toMatch(/^6 glasses is about 1\.5 litres\./)
  })

  it('2. with a kidney or heart condition, there is no goal: the doctor’s limit comes first', () => {
    const w = waterLine({ glasses: 1, goal: 8, limitFluids: true })
    expect(w).toEqual({ line: '1 glass today.', reason: expect.stringMatching(/Ask your doctor/), done: false })
  })

  it('3. keeps counts and goals inside their limits', () => {
    expect([clampGlasses(-1), clampGlasses(31), clampGlasses(4)]).toEqual([0, 30, 4])
    expect([clampGoal(2), clampGoal(20), clampGoal(9)]).toEqual([4, 16, 9])
  })
})
