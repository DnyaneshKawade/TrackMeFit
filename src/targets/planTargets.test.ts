import { describe, expect, it } from 'vitest'
import { planTargetOffer } from './planTargets'

const target = { kcal: 2000, proteinG: 120, carbG: 230, fatG: 60 }

describe('meal plan totals as targets (T-200)', () => {
  it('3. a plan close to the targets offers nothing; a different one offers its rounded totals', () => {
    expect(planTargetOffer({ kcal: 2030, proteinG: 122.4, carbG: 233, fatG: 58 }, target)).toBeNull()
    const o = planTargetOffer({ kcal: 2210.4, proteinG: 131.6, carbG: 250.2, fatG: 70.5 }, target)
    expect(o?.values).toEqual({ kcal: 2210, proteinG: 132, carbG: 250, fatG: 71 })
    expect(o?.why).toBe('Your new meal plan comes to 2,210 calories, 132 g protein, 250 g carbs and 71 g fat. Use these as your daily targets?')
  })

  it('4. no targets yet: the plan is offered; an empty plan is not', () => {
    expect(planTargetOffer({ kcal: 1800, proteinG: 100, carbG: 200, fatG: 60 }, null)?.why).toMatch(/^Your meal plan comes to 1,800 calories/)
    expect(planTargetOffer({ kcal: 0, proteinG: 0, carbG: 0, fatG: 0 }, target)).toBeNull()
  })
})
