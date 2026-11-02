import { describe, expect, it } from 'vitest'
import usdaCsv from '../../data/usda/sr_legacy_macros.csv?raw'
import offCsv from '../../data/off/india_products.csv?raw'
import { buildCatalogue } from './catalogue'
import { createSearchIndex, editsWithin, findFood, normalize, rawFirst, searchFoods, withFoods } from './search'
import { stateOf } from './catalogue'
import type { Food } from './types'

const food = (id: string, name: string, extra: Partial<Food> = {}): Food => ({
  id,
  name,
  state: 'cooked',
  per100g: { kcal: 100, proteinG: 1, carbG: 1, fatG: 1 },
  portions: [],
  source: 'trackMeFit',
  ...extra,
})

describe('food search', () => {
  const index = createSearchIndex([
    food('a', 'Dal tadka', { aliases: ['tadka dal', 'yellow dal'] }),
    food('b', 'Dal makhani', { aliases: ['maa ki dal'] }),
    food('c', 'Toor dal, raw', { state: 'raw', source: 'usda', aliases: ['arhar', 'tuvar'] }),
    food('d', 'Paneer tikka'),
    food('e', 'Dal tadka mix', { source: 'openFoodFacts', brand: 'MTR', state: 'asSold' }),
    food('f', 'Crème brûlée'),
    food('g', 'Dalgona coffee'),
    food('h', 'Moong dal'),
  ])
  const names = (q: string) => searchFoods(index, q).map((f) => f.id)

  it('ignores case, accents and punctuation', () => {
    expect(normalize('  Crème-Brûlée! ')).toBe('creme brulee')
    expect(names('creme brulee')).toEqual(['f'])
  })
  it('puts exact and prefix name matches first, home dishes before products', () => {
    expect(names('dal tadka')).toEqual(['a', 'e'])
    expect(names('dal')[0]).toBe('a')
  })
  it('ranks whole-word matches above partial ones', () => {
    expect(names('dal')).toEqual(['a', 'b', 'e', 'h', 'c', 'g'])
  })
  it('finds foods by alias and by brand', () => {
    expect(names('arhar')).toEqual(['c'])
    expect(names('maa ki')).toEqual(['b'])
    expect(names('mtr')).toEqual(['e'])
  })
  it('matches word starts in any order', () => {
    expect(names('tikka pan')).toEqual(['d'])
    expect(names('xyz')).toEqual([])
    expect(names('   ')).toEqual([])
  })
})

describe('typos in food search (T-054e)', () => {
  const index = createSearchIndex([
    food('a', 'Paneer tikka'),
    food('b', 'Chicken curry'),
    food('c', 'Paneer, plain', { source: 'openFoodFacts', state: 'asSold' }),
    food('d', 'Dal tadka'),
    food('e', 'Chicken keema', { aliases: ['keema curry'] }),
  ])
  const names = (q: string) => searchFoods(index, q).map((f) => f.id)

  it('given a misspelt food name, when searching on the phone, then close spellings are found', () => {
    expect(names('chiken curry')).toEqual(['b', 'e'])
    expect(names('panner tikka')).toEqual(['a'])
    expect(names('panner')).toEqual(['a', 'c'])
  })
  it('given a correct spelling, when it matches, then typo matches rank below it', () => {
    const more = createSearchIndex([food('x', 'Chiken tikka'), food('y', 'Chicken tikka')])
    expect(searchFoods(more, 'chicken tikka').map((f) => f.id)).toEqual(['y', 'x'])
  })
  it('given a short word, when it has a typo, then nothing is guessed', () => {
    expect(names('dsl')).toEqual([])
    expect(editsWithin('dal', 'daal', 1)).toBe(1)
    expect(editsWithin('paneer', 'chicken', 2)).toBe(-1)
  })
})

describe('the bundled catalogue', () => {
  const catalogue = buildCatalogue(usdaCsv, offCsv)
  const index = createSearchIndex(catalogue)

  it('holds dishes, raw foods and packaged products with unique ids', () => {
    const by = (s: string) => catalogue.filter((f) => f.source === s).length
    expect(by('trackMeFit')).toBeGreaterThan(2000)
    expect(by('usda')).toBeGreaterThan(1400)
    expect(by('openFoodFacts')).toBeGreaterThan(3000)
    expect(new Set(catalogue.map((f) => f.id)).size).toBe(catalogue.length)
  })
  it('finds everyday Indian foods by their common names', () => {
    for (const q of ['roti', 'dal', 'atta', 'chawal', 'poha', 'chai']) {
      expect(searchFoods(index, q).length, q).toBeGreaterThan(0)
    }
    expect(searchFoods(index, 'atta')[0].state).toBe('raw')
  })
})

describe('your own foods in search', () => {
  it('come first, replace a food with the same id, and can be found by id', () => {
    const base = createSearchIndex([food('tmf:dish:poha', 'Poha', { source: 'trackMeFit' }), food('usda:1', 'Rice', { source: 'usda' })])
    const mine = food('custom:1', 'Poha', { source: 'user', brand: 'Mom' })
    const index = withFoods(base, [mine])
    expect(searchFoods(index, 'poha').map((f) => f.id)).toEqual(['custom:1', 'tmf:dish:poha'])
    expect(findFood(index, 'usda:1')?.name).toBe('Rice')
    expect(withFoods(index, [{ ...mine, name: 'Poha v2' }]).entries.filter((e) => e.food.id === 'custom:1')).toHaveLength(1)
    expect(withFoods(base, [])).toBe(base)
  })
  it('looks up by id through a map, with your edited food winning', () => {
    const base = createSearchIndex([food('custom:1', 'Poha', { source: 'user' })])
    const index = withFoods(base, [food('custom:1', 'Poha v2', { source: 'user' })])
    expect(index.byId.size).toBe(1)
    expect(findFood(index, 'custom:1')?.name).toBe('Poha v2')
    expect(findFood(index, 'missing')).toBeUndefined()
  })
})

describe('raw first and cooked USDA foods (T-054f)', () => {
  it('given a recipe ingredient search, when raw and packed foods match, then raw foods come first in search order', () => {
    const list = [food('p', 'Toor Dal', { state: 'asSold', source: 'openFoodFacts' }), food('r', 'Toor dal, dry', { state: 'raw' }), food('c', 'Toor dal, boiled', { state: 'cooked' }), food('r2', 'Arhar, dry', { state: 'raw' })]
    expect(rawFirst(list).map((f) => f.id)).toEqual(['r', 'r2', 'p', 'c'])
  })
  it('given a USDA food named boiled or roasted, when the list is built, then it is weighed as eaten, unless it says dry', () => {
    expect(stateOf('Toor dal (pigeon peas), boiled')).toBe('cooked')
    expect(stateOf('Peanuts, dry roasted')).toBe('cooked')
    expect(stateOf('Toor dal (pigeon peas), dry')).toBe('raw')
    expect(stateOf('Buckwheat groats (kuttu), roasted, dry')).toBe('raw')
    const catalogue = buildCatalogue(usdaCsv, offCsv)
    expect(catalogue.find((f) => f.name === 'Toor dal (pigeon peas), boiled')?.state).toBe('cooked')
    expect(catalogue.find((f) => f.name === 'Toor dal (pigeon peas), dry')?.state).toBe('raw')
  })
})
