// Where food search answers come from (T-038): the database when the foods
// are loaded there, otherwise the bundled list, so logging always works. The
// person's own foods are searched on the device and shown first; they are
// never sent to the shared food tables.

import type { SupabaseClient } from '@supabase/supabase-js'
import { FOOD_COLUMNS, fromRow, type FoodRow } from './foodRows'
import { createSearchIndex, searchFoods, type SearchIndex } from './search'
import type { Food } from './types'
import { barcodeForms } from './barcode'
import { fits, isSmart, parseSmartQuery, smartSort } from './smart'

export interface FoodFinder {
  /** Best matches first. */
  search(query: string, limit?: number): Promise<Food[]>
  /** Foods by id, for re-opening recent foods. Missing ids are left out. */
  byIds(ids: string[]): Promise<Map<string, Food>>
  /** The food with this pack barcode, or null (T-018c). */
  byBarcode(code: string): Promise<Food | null>
  /** A pack we don't have, looked up live on Open Food Facts and kept for next
   * time (T-018d). Needs a connection and a sign-in; null when nobody has it. */
  lookupPack?(code: string): Promise<Food | null>
  /** Tell us a food looks wrong (T-042b). Needs a sign-in. */
  report?(r: FoodReportInput): Promise<void>
  /** Count a search that found nothing, by its words only (T-042b). */
  noteMiss?(query: string): Promise<void>
  /** Every food on the phone, for smart search and suggestions (T-190). */
  pool?(): Promise<Food[]>
}

export interface FoodReportInput {
  foodId: string
  foodName: string
  problem: 'numbers' | 'name' | 'portions' | 'other'
  note: string
}

export function localFinder(index: SearchIndex): FoodFinder {
  return {
    search: async (query, limit = 30) => searchFoods(index, query, limit),
    pool: async () => index.entries.map((e) => e.food),
    byIds: async (ids) => {
      const out = new Map<string, Food>()
      for (const id of ids) {
        const f = index.byId.get(id)
        if (f) out.set(id, f)
      }
      return out
    },
    byBarcode: async (code) => {
      for (const c of barcodeForms(code)) {
        const f = index.byBarcode.get(c)
        if (f) return f
      }
      return null
    },
  }
}

/** Search in the database, falling back to the bundled list when the
 * database can't be reached or has no foods loaded yet. */
export function serverFinder(sb: SupabaseClient, fallback: () => Promise<FoodFinder>): FoodFinder {
  let local: Promise<FoodFinder> | null = null
  let ready: Promise<boolean> | null = null
  const bundledFinder = () => (local ??= fallback())
  // Checked once: are the foods loaded?
  const serverReady = () =>
    (ready ??= Promise.resolve(sb.from('foods').select('id', { count: 'exact', head: true })).then(
      ({ count, error }) => !error && (count ?? 0) > 0,
      () => false,
    ))
  const rows = async (fn: 'search_foods' | 'foods_by_id', args: Record<string, unknown>) => {
    const { data, error } = await sb.rpc(fn, args)
    if (error) throw error
    return (data as FoodRow[]).map(fromRow)
  }
  return {
    async search(query, limit = 30) {
      if (await serverReady()) {
        try {
          return await rows('search_foods', { q: query, lim: limit })
        } catch {
          // Offline or a server problem: the bundled list still works.
        }
      }
      return (await bundledFinder()).search(query, limit)
    },
    async byIds(ids) {
      if (!ids.length) return new Map()
      if (await serverReady()) {
        try {
          return new Map((await rows('foods_by_id', { ids })).map((f) => [f.id, f]))
        } catch {
          // Fall through to the bundled list.
        }
      }
      return (await bundledFinder()).byIds(ids)
    },
    async byBarcode(code) {
      if (await serverReady()) {
        try {
          const { data, error } = await sb.from('food_search').select(FOOD_COLUMNS).in('barcode', barcodeForms(code)).order('source_rank').limit(1)
          if (error) throw error
          return data.length ? fromRow(data[0] as unknown as FoodRow) : null
        } catch {
          // Fall through to the bundled list.
        }
      }
      return (await bundledFinder()).byBarcode(code)
    },
    async lookupPack(code) {
      const { data, error } = await sb.functions.invoke('food-pack', { body: { barcode: code } })
      if (error) throw error
      const row = (data as { food: FoodRow | null } | null)?.food
      return row ? fromRow(row) : null
    },
    async report(r) {
      const { error } = await sb.from('food_reports').insert({ food_id: r.foodId, food_name: r.foodName, problem: r.problem, note: r.note.trim() || null })
      // An open report on this food already counts.
      if (error && error.code !== '23505') throw error
    },
    async noteMiss(query) {
      await sb.rpc('note_food_miss', { q: query })
    },
    // Smart search runs on the phone, over the bundled foods.
    pool: async () => (await bundledFinder()).pool!(),
  }
}

/** The person's own foods first, then everything else without repeats. */
export function withMine(finder: FoodFinder, mine: Food[]): FoodFinder {
  if (!mine.length) return finder
  const index = createSearchIndex(mine)
  const own = localFinder(index)
  return {
    async search(query, limit = 30) {
      const [a, b] = await Promise.all([own.search(query, limit), finder.search(query, limit)])
      const seen = new Set(a.map((f) => f.id))
      return [...a, ...b.filter((f) => !seen.has(f.id))].slice(0, limit)
    },
    async byIds(ids) {
      const [a, b] = await Promise.all([own.byIds(ids), finder.byIds(ids.filter((id) => !index.byId.has(id)))])
      return new Map([...b, ...a])
    },
    async byBarcode(code) {
      return (await own.byBarcode(code)) ?? finder.byBarcode(code)
    },
    lookupPack: finder.lookupPack && ((code) => finder.lookupPack!(code)),
    report: finder.report && ((r) => finder.report!(r)),
    noteMiss: finder.noteMiss && ((q) => finder.noteMiss!(q)),
    pool: async () => {
      const rest = finder.pool ? await finder.pool() : []
      return [...mine, ...rest.filter((f) => !index.byId.has(f.id))]
    },
  }
}

/** Search that also reads wishes like "veg under 200 calories" (T-190).
 * A plain name search is passed on as it is. */
export function smartFinder(finder: FoodFinder): FoodFinder {
  return {
    ...finder,
    async search(query, limit = 30) {
      const q = parseSmartQuery(query)
      if (!isSmart(q)) return finder.search(query, limit)
      const found = q.text ? await finder.search(q.text, SMART_POOL) : finder.pool ? await finder.pool() : []
      return smartSort(found.filter((f) => fits(f, q)), q).slice(0, limit)
    },
  }
}

/** How many name matches smart search filters, before the wishes. */
const SMART_POOL = 200
