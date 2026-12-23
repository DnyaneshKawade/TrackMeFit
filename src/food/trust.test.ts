// Spec T-049: food source, the checked badge and repeats in search.
import { describe, expect, it } from 'vitest'
import { foodCheck, mergeDuplicates } from './trust'
import type { Food } from './types'

const food = (over: Partial<Food>): Food => ({
  id: 'x',
  name: 'Rusk',
  state: 'asSold',
  per100g: { kcal: 407, proteinG: 13.5, carbG: 72, fatG: 7.2 },
  portions: [],
  source: 'usda',
  ...over,
})

describe('T-049 checked foods', () => {
  it('1. lab tables and our recipes are checked; labels, own foods and guesses are not', () => {
    expect(foodCheck(food({ source: 'usda' })).checked).toBe(true)
    expect(foodCheck(food({ source: 'ifct' })).checked).toBe(true)
    const dish = foodCheck(food({ source: 'trackMeFit', state: 'cooked' }))
    expect(dish).toEqual({ checked: true, reason: 'Checked. Worked out from a standard home recipe. Your cooking may differ.' })
    expect(foodCheck(food({ source: 'openFoodFacts' }))).toEqual({ checked: false, reason: 'From the pack label. Not checked by us.' })
    expect(foodCheck(food({ source: 'user' })).checked).toBe(false)
    expect(foodCheck(food({ source: 'aiEstimate' })).reason).toBe('A guess, not checked. It may be off.')
  })

  it('2. a label whose numbers don’t add up says so', () => {
    const odd = food({ source: 'openFoodFacts', per100g: { kcal: 100, proteinG: 20, carbG: 40, fatG: 10 } })
    expect(foodCheck(odd).reason).toBe('From the pack label. Not checked by us. These numbers don’t add up. Check the label.')
  })
})

describe('T-031a paneer stand-in', () => {
  it('given a dish made with stand-in paneer, when its source is shown, then it is a close estimate, not checked', () => {
    const tikka = food({ source: 'trackMeFit', state: 'cooked', sourceId: 'standIn:paneer|tmf:dish:paneer-tikka' })
    expect(foodCheck(tikka)).toEqual({ checked: false, reason: 'A close guess. Paneer numbers come from a similar food for now.' })
    const two = food({ source: 'trackMeFit', sourceId: 'standIn:paneer+jaggery+poha|tmf:dish:x' })
    expect(foodCheck(two).reason).toBe('A close guess. Paneer, jaggery and poha numbers come from similar foods for now.')
    // Rows saved before the names were kept still say it plainly.
    expect(foodCheck(food({ source: 'trackMeFit', sourceId: 'standIn:tmf:dish:x' })).reason).toBe('A close guess. Some numbers come from a similar food for now.')
  })
})

describe('T-049 repeats in search', () => {
  it('3. the same food from two sources shows once, keeping the better source in the first place', () => {
    const usda = food({ id: 'usda:1', name: 'Rusk (toast)', source: 'usda' })
    const tmf = food({ id: 'tmf:rusk', name: 'Rusk, toast', source: 'trackMeFit', portions: [{ label: '1 rusk', grams: 10 }] })
    const egg = food({ id: 'egg', name: 'Egg', per100g: { kcal: 143, proteinG: 12.6, carbG: 0.7, fatG: 9.5 } })
    expect(mergeDuplicates([usda, egg, tmf]).map((f) => f.id)).toEqual(['tmf:rusk', 'egg'])
  })

  it('4. packs of one product show once; different numbers or brands stay apart', () => {
    const a = food({ id: 'off:1', name: 'Parle-G', brand: 'Parle', source: 'openFoodFacts', per100g: { kcal: 454, proteinG: 6.9, carbG: 77, fatG: 13 } })
    const b = { ...a, id: 'off:2', per100g: { ...a.per100g, kcal: 455 } }
    const other = { ...a, id: 'off:3', brand: 'Other' }
    const home = { ...a, id: 'off:4', per100g: { ...a.per100g, kcal: 520, fatG: 20 } }
    expect(mergeDuplicates([a, b, other, home]).map((f) => f.id)).toEqual(['off:1', 'off:3', 'off:4'])
  })
})
