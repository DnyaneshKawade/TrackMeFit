// Spec T-190: smart food search reads wishes from plain words.
import { describe, expect, it } from 'vitest'
import { fits, isSmart, parseSmartQuery, smartSort, smartSummary } from './smart'
import { localFinder, smartFinder } from './finder'
import { createSearchIndex } from './search'
import type { Food } from './types'

const f = (id: string, name: string, p: [number, number, number, number], grams = 100, label = '1 katori'): Food => ({
  id, name, source: 'trackMeFit', state: 'cooked',
  per100g: { kcal: p[0], proteinG: p[1], carbG: p[2], fatG: p[3] },
  portions: [{ label, grams }],
})
const sprouts = f('sprouts', 'Moong sprouts chaat', [100, 7, 15, 1])
const chicken = f('chicken', 'Chicken tikka', [150, 25, 3, 5])
const paneer = f('paneer', 'Paneer bhurji', [250, 14, 6, 19], 100)
const samosa = f('samosa', 'Samosa', [300, 5, 30, 18], 80, '1 piece')
const biryani = f('vegbiryani', 'Veg biryani', [160, 4, 28, 4], 250, '1 plate')
const egg = f('egg', 'Boiled egg', [155, 13, 1, 11], 50, '1 egg')
const foods = [sprouts, chicken, paneer, samosa, biryani, egg]
const finder = smartFinder(localFinder(createSearchIndex(foods)))

describe('smart food search (T-190)', () => {
  it('1. "veg snack under 200 calories" shows only veg foods up to 200 calories, fewest first, and says what it read', async () => {
    const q = parseSmartQuery('veg snack under 200 calories')
    expect(q).toMatchObject({ diet: 'veg', maxKcal: 200, text: '' })
    expect(smartSummary(q)).toBe('Showing veg, up to 200 calories.')
    // Samosa: 240 calories a piece. Chicken and egg: not veg.
    expect((await finder.search('veg snack under 200 calories')).map((x) => x.id)).toEqual(['sprouts'])
    expect(parseSmartQuery('nonveg below 300 kcal')).toMatchObject({ diet: 'nonveg', maxKcal: 300 })
    expect(parseSmartQuery('less than 150 cal')).toMatchObject({ maxKcal: 150 })
    expect(parseSmartQuery('at least 20 g protein')).toMatchObject({ minProteinG: 20 })
    expect((await finder.search('20g protein')).map((x) => x.id)).toEqual(['chicken'])
  })

  it('2. "high protein" shows foods with 20% or more calories from protein, most per calorie first', async () => {
    expect((await finder.search('high protein')).map((x) => x.id)).toEqual(['chicken', 'egg', 'sprouts', 'paneer'])
    expect((await finder.search('veg high protein')).map((x) => x.id)).toEqual(['sprouts', 'paneer'])
    expect((await finder.search('protein rich chicken')).map((x) => x.id)).toEqual(['chicken'])
    expect(fits(paneer, parseSmartQuery('low fat'))).toBe(false)
    expect(fits(sprouts, parseSmartQuery('low fat'))).toBe(true)
    expect(fits(chicken, parseSmartQuery('low carb'))).toBe(true)
    expect(fits(biryani, parseSmartQuery('low carb'))).toBe(false)
    expect(fits(sprouts, parseSmartQuery('low calorie'))).toBe(false)
    expect(fits(egg, parseSmartQuery('jain'))).toBe(false)
    expect(fits(paneer, parseSmartQuery('vegan'))).toBe(false)
    expect(fits(egg, parseSmartQuery('eggetarian'))).toBe(true)
    expect(smartSort([egg, chicken], parseSmartQuery('high protein')).map((x) => x.id)).toEqual(['chicken', 'egg'])
  })

  it('3. a plain name searches as before; "veg biryani" still finds Veg biryani', async () => {
    expect(isSmart(parseSmartQuery('dal'))).toBe(false)
    expect(isSmart(parseSmartQuery('protein bar'))).toBe(false)
    expect((await finder.search('samosa')).map((x) => x.id)).toEqual(['samosa'])
    const q = parseSmartQuery('veg biryani')
    expect(q).toMatchObject({ diet: 'veg', text: 'veg biryani' })
    expect((await finder.search('veg biryani')).map((x) => x.id)).toEqual(['vegbiryani'])
  })
})
