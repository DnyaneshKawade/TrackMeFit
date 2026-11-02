// Spec T-190: what to eat now, from the calories and protein left.
import { describe, expect, it } from 'vitest'
import { whatFits } from './whatFits'
import type { Food } from '../food/types'

const f = (id: string, name: string, kcal: number, protein: number, over: Partial<Food> = {}): Food => ({
  id, name, source: 'trackMeFit', state: 'cooked', per100g: { kcal, proteinG: protein, carbG: 10, fatG: 3 },
  portions: [{ label: '1 katori', grams: 100 }], ...over,
})
const sprouts = f('sprouts', 'Moong sprouts chaat', 100, 7)
const chicken = f('chicken', 'Chicken curry', 150, 18)
const paneer = f('paneer', 'Paneer tikka', 220, 16)
const poha = f('poha', 'Poha', 180, 4)
const samosa = f('samosa', 'Samosa', 250, 5)
const sweet = f('ladoo', 'Besan ladoo', 450, 9)
const rawSoya = f('soya', 'Soya chunks, dry', 345, 52, { source: 'usda' })
const pack = f('bar', 'Protein bar', 380, 30, { source: 'openFoodFacts' })
const big = f('thali', 'Veg thali', 700, 20)
const foods = [sprouts, chicken, paneer, poha, samosa, sweet, rawSoya, pack, big]

describe('what fits now (T-190)', () => {
  it('7. up to 3 foods that fit, usual foods first, each with a reason', () => {
    const picks = whatFits({ kcalLeft: 500, proteinLeft: 30, foods, times: new Map([['poha', 1], ['paneer', 4]]), excluded: new Set() })
    expect(picks.map((p) => p.food.id)).toEqual(['chicken', 'paneer', 'sprouts'])
    expect(picks[1].reason).toBe('You often eat this. Fits your 500 calories left. Gives 16 g of your 30 g protein left.')
    expect(picks[0]).toMatchObject({ grams: 100, amount: '1 katori', kcal: 150, proteinG: 18 })
    // With little protein left, filling foods rank first.
    expect(whatFits({ kcalLeft: 300, proteinLeft: 5, foods, times: new Map(), excluded: new Set() })[0].reason).toBe('Fits your 300 calories left.')
    expect(whatFits({ kcalLeft: 80, proteinLeft: 30, foods, times: new Map(), excluded: new Set() })).toEqual([])
  })

  it('8. never fried foods, sweets, foods the diet leaves out, raw items, unknown packs or too big', () => {
    const veg = whatFits({ kcalLeft: 600, proteinLeft: 40, foods, times: new Map(), excluded: new Set(['meat', 'fish', 'egg']) })
    const ids = veg.map((p) => p.food.id)
    expect(ids).not.toContain('chicken')
    for (const no of ['samosa', 'ladoo', 'soya', 'bar', 'thali']) expect(ids).not.toContain(no)
    // A pack the person often eats is fine.
    expect(whatFits({ kcalLeft: 600, proteinLeft: 40, foods: [pack], times: new Map([['bar', 3]]), excluded: new Set() }).map((p) => p.food.id)).toEqual(['bar'])
  })
})
