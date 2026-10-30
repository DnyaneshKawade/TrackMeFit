// Look up a pack we don't have on Open Food Facts (spec T-018d). Kept free of
// Deno and Supabase imports so the rules can be tested; index.ts wires them up.
// The Supabase dashboard editor only sees this folder, so nothing is imported
// from the app: the barcode check and search words copy src/food on purpose,
// and a test keeps them the same.
//
// Order: check the barcode, then our cache of packs, then recent misses, and
// only then ask Open Food Facts. Each answer is cached, so a pack is fetched once.

/** A row of `off_products`, the table kept apart for ODbL data (docs/food-data.md rule 2). */
export interface PackRow {
  id: string
  name: string
  aliases: string[]
  brand: string | null
  source: 'openFoodFacts'
  source_id: string
  barcode: string
  state: 'asSold'
  kcal: number
  protein_g: number
  carb_g: number
  fat_g: number
  portions: { label: string; grams: number }[]
  tags: string[]
  tags_guessed: boolean
  search_name: string
  search_aliases: string[]
  search_terms: string
}

export interface PackDeps {
  /** True when the caller is signed in. */
  signedIn(): Promise<boolean>
  /** A pack already in `off_products`, under any form of the barcode. */
  cached(forms: string[]): Promise<PackRow | null>
  /** True when Open Food Facts had nothing usable for this code recently. */
  missedRecently(code: string): Promise<boolean>
  /** The product JSON from Open Food Facts, or null when it has none. */
  fetchProduct(code: string): Promise<unknown>
  save(row: PackRow): Promise<void>
  saveMiss(code: string): Promise<void>
}

export interface Reply {
  status: number
  body: { food: PackRow | null } | { error: string }
}

/** Same as cleanBarcode in src/food/barcode.ts. */
export function cleanBarcode(text: string): string | null {
  const digits = text.replace(/[\s-]/g, '')
  if (!/^\d+$/.test(digits) || ![8, 12, 13, 14].includes(digits.length)) return null
  let sum = 0
  for (let i = digits.length - 2, w = 3; i >= 0; i--, w = 4 - w) sum += Number(digits[i]) * w
  return (10 - (sum % 10)) % 10 === Number(digits[digits.length - 1]) ? digits : null
}

/** Same as barcodeForms in src/food/barcode.ts. */
export function barcodeForms(code: string): string[] {
  const forms = new Set([code, code.replace(/^0+/, '')])
  if (code.length === 12) forms.add('0' + code)
  if (code.length === 13 && code.startsWith('0')) forms.add(code.slice(1))
  return [...forms].filter((c) => c.length >= 8)
}

/** Same as normalize in src/food/search.ts. */
export const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

const num = (v: unknown): number | null => {
  const n = typeof v === 'string' ? Number(v) : v
  return typeof n === 'number' && Number.isFinite(n) && n >= 0 ? n : null
}
const round1 = (n: number) => Math.round(n * 10) / 10

/** An Open Food Facts product as a pack row, or null when it can't be trusted:
 * no name, no calories or macros per 100 g, or numbers no food can have. */
export function toPackRow(code: string, json: unknown): PackRow | null {
  const p = (json as { product?: Record<string, unknown> } | null)?.product
  if (!p) return null
  const name = String(p.product_name_en || p.product_name || '').trim().slice(0, 120)
  const n = (p.nutriments ?? {}) as Record<string, unknown>
  const protein = num(n.proteins_100g)
  const carb = num(n.carbohydrates_100g)
  const fat = num(n.fat_100g)
  const kj = num(n.energy_100g)
  let kcal = num(n['energy-kcal_100g']) ?? (kj !== null ? kj / 4.184 : null)
  if (!name || protein === null || carb === null || fat === null) return null
  // Some packs give only the macros: work the calories out from them.
  kcal ??= protein * 4 + carb * 4 + fat * 9
  if (kcal > 950 || protein + carb + fat > 101) return null
  const brand = String(p.brands ?? '').split(',')[0].trim().slice(0, 80) || null
  const serving = num(p.serving_quantity)
  const searchName = normalize(name)
  return {
    id: `off:${code}`,
    name,
    aliases: [],
    brand,
    source: 'openFoodFacts',
    source_id: code,
    barcode: code,
    state: 'asSold',
    kcal: Math.round(kcal),
    protein_g: round1(protein),
    carb_g: round1(carb),
    fat_g: round1(fat),
    // "1 serving" only when the pack says how many grams that is.
    portions: serving && serving <= 2000 ? [{ label: '1 serving', grams: round1(serving) }] : [],
    tags: [],
    tags_guessed: false,
    search_name: searchName,
    search_aliases: [],
    search_terms: [searchName, normalize(brand ?? '')].filter(Boolean).join(' '),
  }
}

export async function handlePackLookup(input: unknown, deps: PackDeps): Promise<Reply> {
  const raw = (input as { barcode?: unknown } | null)?.barcode
  const code = typeof raw === 'string' ? cleanBarcode(raw) : null
  if (!code) return { status: 400, body: { error: 'bad barcode' } }
  if (!(await deps.signedIn().catch(() => false))) return { status: 401, body: { error: 'not signed in' } }
  try {
    const hit = await deps.cached(barcodeForms(code))
    if (hit) return { status: 200, body: { food: hit } }
    if (await deps.missedRecently(code)) return { status: 200, body: { food: null } }
    const row = toPackRow(code, await deps.fetchProduct(code))
    if (row) await deps.save(row)
    else await deps.saveMiss(code)
    return { status: 200, body: { food: row } }
  } catch {
    return { status: 502, body: { error: 'lookup failed' } }
  }
}
