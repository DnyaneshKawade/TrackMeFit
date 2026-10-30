import { describe, expect, it } from 'vitest'
import { barcodeForms as fnForms, cleanBarcode as fnClean, handlePackLookup, normalize as fnNormalize, toPackRow, type PackDeps, type PackRow } from '../../supabase/functions/food-pack/handler'
import { barcodeForms, cleanBarcode } from './barcode'
import { normalize } from './search'
import { fromRow } from './foodRows'

// Look up packs we don't have on Open Food Facts (spec T-018d).

const CODE = '8901063010321'
const product = (over: Record<string, unknown> = {}, nutriments: Record<string, unknown> = {}) => ({
  status: 1,
  product: {
    code: CODE,
    product_name: 'Marie Gold Biscuits',
    brands: 'Britannia, Britannia Industries',
    serving_quantity: 25,
    nutriments: { 'energy-kcal_100g': 444, proteins_100g: 7.5, carbohydrates_100g: 76, fat_100g: 12.3, ...nutriments },
    ...over,
  },
})

function fakeDeps(opts: { signedIn?: boolean; cached?: PackRow; missed?: boolean; json?: unknown; fail?: boolean } = {}) {
  const calls: string[] = []
  const deps: PackDeps = {
    signedIn: async () => opts.signedIn ?? true,
    async cached(forms) {
      calls.push(`cached ${forms.join(',')}`)
      return opts.cached ?? null
    },
    async missedRecently() {
      return !!opts.missed
    },
    async fetchProduct(code) {
      calls.push(`fetch ${code}`)
      if (opts.fail) throw new Error('down')
      return opts.json ?? null
    },
    async save(row) {
      calls.push(`save ${row.id}`)
    },
    async saveMiss(code) {
      calls.push(`miss ${code}`)
    },
  }
  return { deps, calls }
}

describe('pack lookup (T-018d)', () => {
  it('1. a product becomes a pack row with source, state, brand, macros per 100 g and a serving', () => {
    const row = toPackRow(CODE, product())!
    expect(row).toMatchObject({
      id: `off:${CODE}`,
      name: 'Marie Gold Biscuits',
      brand: 'Britannia',
      source: 'openFoodFacts',
      state: 'asSold',
      barcode: CODE,
      kcal: 444,
      protein_g: 7.5,
      carb_g: 76,
      fat_g: 12.3,
      portions: [{ label: '1 serving', grams: 25 }],
      search_terms: 'marie gold biscuits britannia',
    })
    expect(fromRow(row as never)).toMatchObject({ source: 'openFoodFacts', state: 'asSold', per100g: { kcal: 444 } })
  })

  it('2. calories come from kJ or the macros when the pack has no kcal; untrustworthy packs are left out', () => {
    expect(toPackRow(CODE, product({}, { 'energy-kcal_100g': undefined, energy_100g: 1858 }))!.kcal).toBe(444)
    expect(toPackRow(CODE, product({}, { 'energy-kcal_100g': undefined }))!.kcal).toBe(445)
    expect(toPackRow(CODE, product({ product_name: '' }))).toBeNull()
    expect(toPackRow(CODE, product({}, { fat_100g: undefined }))).toBeNull()
    expect(toPackRow(CODE, product({}, { 'energy-kcal_100g': 4440 }))).toBeNull()
    expect(toPackRow(CODE, product({}, { proteins_100g: -1 }))).toBeNull()
    expect(toPackRow(CODE, { status: 0 })).toBeNull()
    expect(toPackRow(CODE, product({ serving_quantity: undefined }))!.portions).toEqual([])
  })

  it('3. a pack already kept is returned without asking Open Food Facts', async () => {
    const kept = toPackRow(CODE, product())!
    const { deps, calls } = fakeDeps({ cached: kept })
    expect(await handlePackLookup({ barcode: CODE }, deps)).toEqual({ status: 200, body: { food: kept } })
    expect(calls).toEqual([`cached ${barcodeForms(CODE).join(',')}`])
  })

  it('4. a new pack is fetched once and kept; a missing one is noted and not asked again', async () => {
    const found = fakeDeps({ json: product() })
    expect((await handlePackLookup({ barcode: CODE }, found.deps)).body).toMatchObject({ food: { id: `off:${CODE}` } })
    expect(found.calls.slice(1)).toEqual([`fetch ${CODE}`, `save off:${CODE}`])
    const none = fakeDeps({ json: { status: 0 } })
    expect(await handlePackLookup({ barcode: CODE }, none.deps)).toEqual({ status: 200, body: { food: null } })
    expect(none.calls.slice(1)).toEqual([`fetch ${CODE}`, `miss ${CODE}`])
    const recent = fakeDeps({ missed: true })
    expect(await handlePackLookup({ barcode: CODE }, recent.deps)).toEqual({ status: 200, body: { food: null } })
    expect(recent.calls).not.toContain(`fetch ${CODE}`)
  })

  it('5. a wrong barcode, no sign-in or a failed fetch is refused, and a failed fetch is not noted as missing', async () => {
    expect((await handlePackLookup({ barcode: '8901063010322' }, fakeDeps().deps)).status).toBe(400)
    expect((await handlePackLookup(null, fakeDeps().deps)).status).toBe(400)
    expect((await handlePackLookup({ barcode: CODE }, fakeDeps({ signedIn: false }).deps)).status).toBe(401)
    const down = fakeDeps({ fail: true })
    expect((await handlePackLookup({ barcode: CODE }, down.deps)).status).toBe(502)
    expect(down.calls).not.toContain(`miss ${CODE}`)
  })

  it('6. the function’s copies of the barcode check and search words match the app', () => {
    for (const t of [CODE, '8901063010322', '036000291452', '96385074', '12 34', ' 890-1063-010321 '])
      expect([fnClean(t), t && fnClean(t) && fnForms(fnClean(t)!)]).toEqual([cleanBarcode(t), t && cleanBarcode(t) && barcodeForms(cleanBarcode(t)!)])
    for (const s of ['Café Coffee Day!', 'MTR  Rava-Idli', 'Haldiram’s Bhujia 200g']) expect(fnNormalize(s)).toBe(normalize(s))
  })
})
