import { describe, expect, it, vi } from 'vitest'
import { barcodeForms, cleanBarcode } from './barcode'
import { localFinder, serverFinder, withMine } from './finder'
import { toRow } from './foodRows'
import { createSearchIndex } from './search'
import type { Food } from './types'

// Finding a pack by its barcode (spec T-018c).

const pack = (id: string, barcode: string, source: Food['source'] = 'openFoodFacts'): Food => ({
  id,
  name: 'Parle-G',
  brand: 'Parle',
  state: 'asSold',
  per100g: { kcal: 450, proteinG: 7, carbG: 77, fatG: 12.5 },
  portions: [],
  source,
  barcode,
})

describe('barcodes (T-018c)', () => {
  it('1. reads EAN-13, EAN-8 and UPC-A numbers and refuses typing mistakes', () => {
    expect(cleanBarcode('8901063010321')).toBe('8901063010321')
    expect(cleanBarcode(' 8901063 010321 ')).toBe('8901063010321')
    expect(cleanBarcode('96385074')).toBe('96385074')
    expect(cleanBarcode('036000291452')).toBe('036000291452')
    expect(cleanBarcode('8901063010322')).toBeNull()
    expect(cleanBarcode('12345')).toBeNull()
    expect(cleanBarcode('89010630103a1')).toBeNull()
    expect(barcodeForms('036000291452')).toEqual(['036000291452', '36000291452', '0036000291452'])
  })

  it('2. finds a pack on the phone, in the person’s own foods first', async () => {
    const theirs = pack('off:8901063010321', '8901063010321')
    const mine = pack('custom:1', '8901063010321', 'user')
    const local = localFinder(createSearchIndex([theirs]))
    expect((await local.byBarcode('8901063010321'))?.id).toBe('off:8901063010321')
    expect(await local.byBarcode('96385074')).toBeNull()
    expect((await withMine(local, [mine]).byBarcode('8901063010321'))?.id).toBe('custom:1')
    const upc = localFinder(createSearchIndex([pack('off:0036000291452', '0036000291452')]))
    expect((await upc.byBarcode('036000291452'))?.id).toBe('off:0036000291452')
  })

  it('3. asks the database once, by barcode, and falls back to the phone list offline', async () => {
    const asked: unknown[] = []
    const row = toRow(pack('off:8901063010321', '8901063010321'))
    const chain = {
      select: (cols: string, opts?: { head?: boolean }) => (opts?.head ? Promise.resolve({ count: 5000, error: null }) : (asked.push(cols), chain)),
      in: (col: string, vals: string[]) => (asked.push([col, vals]), chain),
      order: () => chain,
      limit: () => Promise.resolve({ data: [row], error: null }),
    }
    const sb = { from: vi.fn(() => chain), rpc: vi.fn() } as never
    const found = await serverFinder(sb, () => Promise.resolve(localFinder(createSearchIndex([])))).byBarcode('8901063010321')
    expect(found?.name).toBe('Parle-G')
    expect(asked).toContainEqual(['barcode', ['8901063010321']])

    const offline = { from: () => ({ select: () => Promise.resolve({ count: null, error: new Error('offline') }) }), rpc: vi.fn() } as never
    const phone = () => Promise.resolve(localFinder(createSearchIndex([pack('off:96385074', '96385074')])))
    expect((await serverFinder(offline, phone).byBarcode('96385074'))?.id).toBe('off:96385074')
  })
})
