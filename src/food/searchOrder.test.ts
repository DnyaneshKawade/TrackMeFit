// Spec T-241: home dishes with household amounts come first in food search.
import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { buildCatalogue } from './catalogue'
import { createSearchIndex, searchFoods } from './search'
import type { Food } from './types'

const index = createSearchIndex(buildCatalogue(readFileSync('data/usda/sr_legacy_macros.csv', 'utf8'), readFileSync('data/off/india_products.csv', 'utf8')))
const top = (q: string, n = 3) => searchFoods(index, q, n, false).map((f) => f.name)

const food = (id: string, name: string, aliases: string[], amounts: boolean): Food => ({
  id, name, aliases, source: 'usda', state: 'cooked', per100g: { kcal: 100, proteinG: 1, carbG: 1, fatG: 1 },
  portions: amounts ? [{ label: '1 katori', grams: 150 }] : [],
})

describe('search order (T-241)', () => {
  it('1. among equal matches, a food with household amounts comes first', () => {
    const i = createSearchIndex([food('a', 'Dal', [], false), food('b', 'Dal', [], true)])
    expect(searchFoods(i, 'dal').map((f) => f.id)).toEqual(['b', 'a'])
  })

  it('2. a word at the start of the name beats the same word in an alias', () => {
    const i = createSearchIndex([food('a', '2 roti + dal', ['roti dal plate'], true), food('b', 'Roti with ghee', [], true)])
    expect(searchFoods(i, 'roti').map((f) => f.id)).toEqual(['b', 'a'])
  })

  it('3. common words find what people eat first', () => {
    expect(top('roti', 1)).toEqual(['Roti / phulka (no ghee)'])
    expect(top('chapati', 1)).toEqual(['Roti / phulka (no ghee)'])
    expect(top('egg', 1)).toEqual(['Boiled egg'])
    expect(top('chicken').some((n) => /skin, /i.test(n) && !/with skin/i.test(n))).toBe(false)
    expect(top('roti', 4)).toContain('Roti with ghee')
  })
})
