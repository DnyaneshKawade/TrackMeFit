import { describe, expect, it } from 'vitest'
import { usdaBulk } from './usdaBulk'

// Spec T-015: the USDA bulk list.

const head = 'fdc_id,ndb_number,category,description,kcal,protein_g,carb_g,fat_g'
const sr = [
  head,
  '1,1,Vegetables and Vegetable Products,"Kale, raw",49,4.28,8.75,0.93',
  '2,2,Legumes and Legume Products,"Beans, navy, mature seeds, cooked, boiled, without salt",140,8.23,26.05,0.62',
  '3,3,Fast Foods,"Fast foods, hamburger",250,12,30,9',
  '4,4,Baked Products,"KELLOGG\'S, Eggo, waffles",270,6,40,9',
  '5,5,Baked Products,"Pepperidge Farm, Goldfish, Baked Snack Crackers, Cheddar",450,10,60,18',
  '6,6,Soups,"Soup, bean with bacon, condensed, single brand",120,6,16,4',
  '7,7,Spices and Herbs,"Spices, turmeric, ground",312,9.68,67.14,3.25',
].join('\n')
const foundation = [head, '100,1,Vegetables and Vegetable Products,"Kale, raw",35,2.92,4.42,1.49'].join('\n')

describe('USDA bulk list (T-015)', () => {
  it('1. keeps generic foods and leaves out fast food, brands and foods we already have', () => {
    const foods = usdaBulk(sr, foundation, new Set(['usda:7']))
    expect(foods.map((f) => f.name)).toEqual(['Kale, raw', 'Beans, navy, mature seeds, cooked, boiled, without salt'])
  })

  it('2. Foundation wins over SR Legacy for the same name, and each food carries its source and state', () => {
    const foods = usdaBulk(sr, foundation, new Set())
    const kale = foods.find((f) => f.name === 'Kale, raw')!
    expect(kale).toMatchObject({ id: 'usda:100', source: 'usda', sourceId: '100', state: 'raw', portions: [], tagsGuessed: true })
    expect(kale.per100g).toEqual({ kcal: 35, proteinG: 2.92, carbG: 4.42, fatG: 1.49 })
    expect(foods.find((f) => f.id === 'usda:2')!.state).toBe('cooked')
  })
})
