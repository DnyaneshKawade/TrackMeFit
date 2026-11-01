// Spec T-146: the first steps card.
import { describe, expect, it } from 'vitest'
import { firstSteps } from './firstSteps'

describe('T-146 first steps', () => {
  it('4. starts at 2 of 5 done, as setup and the plan are finished', () => {
    const s = firstSteps({ meal: false, workout: false, weighIn: false })
    expect(s.count).toBe(2)
    expect(s.items.map((i) => i.label)).toEqual(['Answer the setup questions', 'Get your plan', 'Log one meal', 'Log one workout', 'Weigh in again on another day'])
    expect(firstSteps({ meal: true, workout: false, weighIn: true }).count).toBe(4)
    expect(firstSteps({ meal: true, workout: true, weighIn: true }).finished).toBe(true)
  })

  it('starts at 0 of 5 when setup was skipped', () => {
    const s = firstSteps({ meal: false, workout: false, weighIn: false, setup: false })
    expect(s.count).toBe(0)
    expect(s.items.map((i) => i.label).at(-1)).toBe('Weigh in once')
    expect(firstSteps({ meal: true, workout: true, weighIn: true, setup: false }).count).toBe(3)
    // Targets or a meal plan added later tick "Get your plan".
    expect(firstSteps({ meal: false, workout: false, weighIn: false, setup: false, plan: true }).items[1].done).toBe(true)
  })
})
