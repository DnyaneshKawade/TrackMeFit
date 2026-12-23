// Spec T-190: a meal typed in one line.
import { describe, expect, it } from 'vitest'
import { amountOf, looksLikeMeal, parseItem, parseMealLine, rankForLine } from './mealLine'
import type { Food } from './types'

const food = (name: string, portions: Food['portions']): Food => ({
  id: name, name, source: 'trackMeFit', state: 'cooked', per100g: { kcal: 100, proteinG: 5, carbG: 10, fatG: 3 }, portions,
})

describe('one-line meal (T-190)', () => {
  it('4. "2 roti, 1 katori dal and half plate rice" gives three foods; Hindi numbers work', () => {
    expect(parseMealLine('2 roti, 1 katori dal and half plate rice').map((i) => [i.count, i.unit, i.words])).toEqual([
      [2, null, 'roti'],
      [1, 'katori', 'dal'],
      [0.5, 'plate', 'rice'],
    ])
    expect(parseMealLine('do roti aur aadha katori sabzi + dedh glass chaas').map((i) => [i.count, i.unit, i.words])).toEqual([
      [2, null, 'roti'],
      [0.5, 'katori', 'sabzi'],
      [1.5, 'glass', 'chaas'],
    ])
    expect(parseItem('200g paneer')).toMatchObject({ count: 200, unit: 'g', words: 'paneer' })
    expect(parseItem('1/2 cup of oats')).toMatchObject({ count: 0.5, unit: 'cup', words: 'oats' })
    expect(parseItem('½ katori curd')).toMatchObject({ count: 0.5, unit: 'katori', words: 'curd' })
    expect(parseItem('1.5 roti')).toMatchObject({ count: 1.5, words: 'roti' })
    expect(parseItem('2 katori')).toBeNull()
    expect(looksLikeMeal('dal')).toBe(false)
    expect(looksLikeMeal('2 roti')).toBe(true)
    expect(looksLikeMeal('rice and dal')).toBe(true)
  })

  it('5. a unit the food has wins; no unit uses the first amount; grams stay grams; a guess is marked', () => {
    const dal = food('Dal', [{ label: '1 katori', grams: 150 }, { label: '1 bowl (large)', grams: 250 }])
    const roti = food('Roti', [{ label: '1 roti', grams: 40 }])
    const plain = food('Peanuts', [])
    expect(amountOf(parseItem('2 katori dal')!, dal)).toEqual({ grams: 300, how: '2 × 1 katori', check: false })
    expect(amountOf(parseItem('3 roti')!, roti)).toEqual({ grams: 120, how: '3 × 1 roti', check: false })
    expect(amountOf(parseItem('150 g dal')!, dal)).toEqual({ grams: 150, how: '150 g', check: false })
    expect(amountOf(parseItem('1 plate roti')!, roti)).toMatchObject({ grams: 40, check: true })
    expect(amountOf(parseItem('peanuts')!, plain)).toEqual({ grams: 100, how: '100 g, a guess', check: true })
  })
})

describe('one-line meal matches (T-190)', () => {
  it('5. a food with an amount named like the unit or food comes first; grams keep search order', () => {
    const packaged = food('Roti, packaged', [])
    const plate = food('2 roti + dal', [{ label: '1 plate', grams: 230 }])
    const ghee = food('Roti with ghee', [{ label: '1 roti', grams: 43 }])
    expect(rankForLine([packaged, plate, ghee], parseItem('2 roti')!).map((f) => f.name)).toEqual(['Roti with ghee', '2 roti + dal', 'Roti, packaged'])
    expect(rankForLine([packaged, plate, ghee], parseItem('1 plate roti')!).map((f) => f.name)).toEqual(['2 roti + dal', 'Roti with ghee', 'Roti, packaged'])
    expect(rankForLine([packaged, plate], parseItem('80 g roti')!).map((f) => f.name)).toEqual(['Roti, packaged', '2 roti + dal'])
  })
})

describe('spoken meals (T-194)', () => {
  it('2. a spoken meal with no commas splits at each number; "chicken 65" stays one food', () => {
    expect(parseMealLine('two roti one katori dal and half plate rice').map((i) => [i.count, i.unit, i.words])).toEqual([
      [2, null, 'roti'],
      [1, 'katori', 'dal'],
      [0.5, 'plate', 'rice'],
    ])
    expect(parseMealLine('do roti 200 g paneer').map((i) => i.words)).toEqual(['roti', 'paneer'])
    expect(parseMealLine('1 plate chicken 65').map((i) => i.words)).toEqual(['chicken 65'])
    expect(parseMealLine('cup of tea with a biscuit').map((i) => i.words)).toEqual(['tea with a biscuit'])
  })
})
