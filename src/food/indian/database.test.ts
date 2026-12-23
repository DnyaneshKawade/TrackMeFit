import { describe, expect, it } from 'vitest'
import usdaCsv from '../../../data/usda/sr_legacy_macros.csv?raw'
import { buildIndianDatabase } from './database'
import { amountFor } from '../types'
import { ingredientById } from './ingredients'
import { RECIPES } from './recipes'
import { STAND_INS } from './standIns'

// Runs against the real USDA SR Legacy table in data/usda/.
const db = buildIndianDatabase(usdaCsv)
const dish = (key: string) => db.dishes.find((d) => d.food.id === `tmf:dish:${key}`)!

describe('Indian food database built from USDA', () => {
  it('matches every USDA ingredient; only label ingredients are left', () => {
    for (const u of db.unresolvedIngredients) expect(ingredientById.get(u.id)?.values.kind, u.id).toBe('label')
  })


  it('computes every dish except those waiting on label values', () => {
    for (const d of db.pendingDishes) {
      for (const id of d.missing) expect(ingredientById.get(id)?.values.kind, `${d.id}: ${id}`).toBe('label')
    }
    expect(db.dishes.length).toBeGreaterThanOrEqual(22)
  })

  it('given paneer has no label yet, when dishes are built, then paneer dishes use queso fresco and are marked as estimates (T-031a)', () => {
    const paneer = db.ingredients.get('tmf:ing:paneer')!
    expect(paneer).toMatchObject({ sourceId: 'standIn:paneer|usda:172223', per100g: { kcal: 299, proteinG: 18.09 } })
    expect(dish('paneer-bhurji').food.sourceId).toBe('standIn:paneer|tmf:dish:paneer-bhurji')
    expect(dish('paneer-tikka').food.sourceId).toBe('standIn:paneer|tmf:dish:paneer-tikka')
    expect(dish('rajma').food.sourceId).toBe('tmf:dish:rajma')
    expect(db.pendingDishes.some((d) => d.missing.includes('tmf:ing:paneer'))).toBe(false)
  })

  it('given jaggery, poha, millets and other label foods have no label yet, when dishes are built, then they use a close USDA food and name it (T-031b)', () => {
    for (const [id, s] of Object.entries(STAND_INS)) {
      expect(db.ingredients.get(id)?.sourceId, id).toMatch(new RegExp(`^standIn:${s.word}\\|usda:\\d+$`))
    }
    expect(db.pendingDishes.some((d) => d.missing.some((m) => m in STAND_INS))).toBe(false)
    const sweet = db.dishes.find((d) => d.food.sourceId?.includes('jaggery'))!
    expect(sweet.food.sourceId).toMatch(/^standIn:[a-z +]*jaggery[a-z +]*\|tmf:dish:/)
    expect(db.pendingDishes.length).toBeLessThan(300)
  })

  it('given khoya has no label yet, when dishes are built, then it is buffalo milk with the water cooked off (T-031c)', () => {
    // 4.4 times "Milk, indian buffalo, fluid" (97 calories, 3.75 g protein, 5.18 g carbs, 6.89 g fat).
    expect(db.ingredients.get('tmf:ing:khoya')).toMatchObject({ sourceId: 'standIn:khoya|usda:171280', per100g: { kcal: 427, proteinG: 16.5, carbG: 22.8, fatG: 30.3 } })
    expect(db.pendingDishes.some((d) => d.missing.includes('tmf:ing:khoya'))).toBe(false)
    expect(db.pendingDishes.length).toBeLessThan(220)
  })

  it('given greens, gourds and makhana have no label yet, when dishes are built, then they use a close USDA food (T-031d)', () => {
    expect(db.ingredients.get('tmf:ing:methi-leaves')?.sourceId).toMatch(/^standIn:methi leaves\|usda:/)
    expect(db.ingredients.get('tmf:ing:makhana')?.per100g.kcal).toBe(332)
    expect(dish('parwal-sabzi').food.sourceId).toBe('standIn:parwal|tmf:dish:parwal-sabzi')
    expect(db.pendingDishes.some((d) => d.missing.includes('tmf:ing:methi-leaves'))).toBe(false)
    expect(db.pendingDishes.length).toBeLessThan(120)
  })

  it('given syrups and dried prawns have no label yet, when dishes are built, then they use a close USDA food; papad is a USDA food (T-031e)', () => {
    expect(dish('rose-milk').food.sourceId).toBe('standIn:rose syrup|tmf:dish:rose-milk')
    // 3 times USDA raw shrimp (85 calories, 20.1 g protein).
    expect(db.ingredients.get('tmf:ing:nonveg2-dried-prawns')?.per100g).toMatchObject({ kcal: 255, proteinG: 60.3 })
    expect(db.ingredients.get('tmf:ing:westeast-papad')?.source).toBe('usda')
    expect(dish('masala-papad').food.sourceId).not.toMatch(/^standIn:/)
    expect(db.pendingDishes.length).toBeLessThan(100)
  })

  it('given a paneer label arrives, when dishes are built, then paneer dishes use it and are no longer estimates (T-031a)', () => {
    const withLabel = buildIndianDatabase(usdaCsv, { 'tmf:ing:paneer': { kcal: 265, proteinG: 18.3, carbG: 1.2, fatG: 20.8 } })
    expect(withLabel.ingredients.get('tmf:ing:paneer')).toMatchObject({ sourceId: 'label', per100g: { kcal: 265 } })
    expect(withLabel.dishes.find((d) => d.food.id === 'tmf:dish:paneer-bhurji')!.food.sourceId).toBe('tmf:dish:paneer-bhurji')
  })

  it('finds every usda:<fdc_id> ingredient used by a recipe', () => {
    const missing = db.pendingDishes.flatMap((d) => d.missing).filter((id) => id.startsWith('usda:'))
    expect(missing).toEqual([])
  })

  // Dish calories are summed from USDA's measured energy, while protein x 4 +
  // carbs x 4 + fat x 9 overstates it for vegetables and fruit (USDA carbs
  // include fibre). So the check allows 20%, or 15 calories per 100 g for light foods.
  it('has calories that roughly agree with the macros for every dish', () => {
    for (const d of db.dishes) {
      const gap = d.energyMismatch * d.food.per100g.kcal
      expect(d.energyMismatch < 0.2 || gap < 15, `${d.food.id}: ${d.energyMismatch.toFixed(2)}`).toBe(true)
    }
  })

  it('keeps every dish between 0 and 900 calories per 100 g', () => {
    for (const d of db.dishes) {
      expect(d.food.per100g.kcal, d.food.id).toBeGreaterThanOrEqual(0)
      expect(d.food.per100g.kcal, d.food.id).toBeLessThanOrEqual(900)
    }
  })

  // T-034: leafy-green sabzis are light dishes. Fat (oil, ghee, butter) stays
  // at 6% or less of the solid ingredients, as in a home kitchen. Dhaba and
  // restaurant versions are meant to be rich, so they are left out.
  it('keeps fat in leafy-green dishes at a home-kitchen level', () => {
    const green = /saag|\bshak\b|\bhaak\b|xaak|\bsaga\b|greens|lingri|fern/i
    const fat = /\boil\b|ghee|butter/i
    let checked = 0
    for (const r of RECIPES) {
      if (!green.test(r.name) || /thali|plate|meal|achaar|pickle|dhaba|restaurant/i.test(r.name)) continue
      const solid = r.ingredients.filter((i) => i.foodId !== 'tmf:ing:water')
      const total = solid.reduce((s, i) => s + i.grams, 0)
      const fatG = solid.filter((i) => fat.test(db.ingredients.get(i.foodId)?.name ?? '')).reduce((s, i) => s + i.grams, 0)
      expect(fatG / total, r.id).toBeLessThanOrEqual(0.06)
      checked++
    }
    expect(checked).toBeGreaterThan(20)
  })

  it('has more than 1,000 computed dishes', () => {
    expect(db.dishes.length).toBeGreaterThan(1000)
  })

  it('keeps USDA ids on ingredients for attribution', () => {
    expect(db.ingredients.get('tmf:ing:rice')).toMatchObject({ source: 'usda', sourceId: '169756' })
  })

  // Sense checks against well-known values, with generous ranges.
  it('gives sensible values for everyday foods', () => {
    expect(dish('steamed-rice').food.per100g.kcal).toBeGreaterThan(110)
    expect(dish('steamed-rice').food.per100g.kcal).toBeLessThan(135)
    const roti = amountFor(dish('roti').food, 40)
    expect(roti.kcal).toBeGreaterThan(90)
    expect(roti.kcal).toBeLessThan(115)
    const dal = amountFor(dish('dal-tadka').food, 150)
    expect(dal.proteinG).toBeGreaterThan(4)
    expect(dal.proteinG).toBeLessThan(8)
  })

  it('carries search aliases onto the dishes', () => {
    expect(dish('roti').food.aliases).toContain('chapati')
  })
})
