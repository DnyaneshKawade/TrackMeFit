// Admin phase 2, foods (spec T-042b): foods people share, wrong-food
// reports, searches that found nothing, fixing our foods, and own exercises
// many people add. Content admins and owners, after the second step. The
// database checks every rule; this only calls it.

import type { SupabaseClient } from '@supabase/supabase-js'
import { fromRow, type FoodRow } from '../food/foodRows'
import type { Food, FoodState, Per100g, Portion } from '../food/types'

/** A food a person asked to share, waiting for a check. No person is shown. */
export interface SharedFood {
  id: string
  name: string
  brand: string | null
  barcode: string | null
  state: FoodState
  per100g: Per100g
  portions: Portion[]
  isRecipe: boolean
  sharedAt: string
}

export type FoodProblem = 'numbers' | 'name' | 'portions' | 'other'

export interface FoodReport {
  id: string
  foodId: string
  foodName: string
  problem: FoodProblem
  note: string | null
  createdAt: string
  /** People with an open report on the same food. */
  reporters: number
}

export interface FoodMiss {
  q: string
  times: number
  lastAt: string
}

export interface PopularExercise {
  name: string
  people: number
}

/** New name and numbers per 100 g. */
export interface FoodFix {
  name: string
  kcal: number
  proteinG: number
  carbG: number
  fatG: number
}

export interface FoodAdmin {
  queue(): Promise<SharedFood[]>
  /** Approve puts a copy in the food list for everyone; reject keeps it private. */
  review(id: string, approve: boolean, reason: string): Promise<void>
  reports(): Promise<FoodReport[]>
  closeReport(id: string, fixed: boolean, reason: string): Promise<void>
  /** Searches with no results in the last 30 days, most often first. */
  misses(): Promise<FoodMiss[]>
  popularExercises(): Promise<PopularExercise[]>
  /** Our foods only; Open Food Facts packs can't be changed here. */
  search(q: string): Promise<Food[]>
  edit(id: string, fix: FoodFix, reason: string): Promise<void>
}

/** In-memory stand-in with the same rules, for screen tests. */
export function memoryFoodAdmin(opts: {
  queue?: SharedFood[]
  reports?: FoodReport[]
  misses?: FoodMiss[]
  popular?: PopularExercise[]
  foods?: Food[]
} = {}): FoodAdmin & { log: string[] } {
  const log: string[] = []
  const queue = new Map((opts.queue ?? []).map((f) => [f.id, f]))
  const reports = new Map((opts.reports ?? []).map((r) => [r.id, r]))
  const foods = new Map((opts.foods ?? []).map((f) => [f.id, { ...f }]))
  const reason = (r: string) => {
    if (!r.trim()) throw new Error('a reason is needed')
  }
  return {
    log,
    async queue() {
      return [...queue.values()]
    },
    async review(id, approve, why) {
      reason(why)
      if (!queue.delete(id)) throw new Error('food not waiting')
      log.push(`${approve ? 'approve' : 'reject'} food ${id} ${why}`)
    },
    async reports() {
      return [...reports.values()]
    },
    async closeReport(id, fixed, why) {
      reason(why)
      if (!reports.delete(id)) throw new Error('report not open')
      log.push(`${fixed ? 'fix' : 'dismiss'} report ${id} ${why}`)
    },
    async misses() {
      return [...(opts.misses ?? [])]
    },
    async popularExercises() {
      return [...(opts.popular ?? [])]
    },
    async search(q) {
      const words = q.trim().toLowerCase()
      return [...foods.values()].filter((f) => f.source !== 'openFoodFacts' && f.name.toLowerCase().includes(words))
    },
    async edit(id, fix, why) {
      reason(why)
      const f = foods.get(id)
      if (!f) throw new Error('no such food')
      if (fix.kcal > 950 || [fix.proteinG, fix.carbG, fix.fatG].some((n) => n > 100)) throw new Error('food values not valid')
      Object.assign(f, { name: fix.name, per100g: { kcal: fix.kcal, proteinG: fix.proteinG, carbG: fix.carbG, fatG: fix.fatG } })
      log.push(`edit food ${id} ${why}`)
    },
  }
}

const num = (v: unknown) => Number(v)

export function supabaseFoodAdmin(sb: SupabaseClient): FoodAdmin {
  const rpc = async <T>(fn: string, args: Record<string, unknown> = {}) => {
    const { data, error } = await sb.rpc(fn, args)
    if (error) throw error
    return (data ?? []) as T
  }
  return {
    async queue() {
      const rows = await rpc<Record<string, unknown>[]>('admin_food_queue')
      return rows.map((r) => ({
        id: r.id as string,
        name: r.name as string,
        brand: (r.brand as string | null) ?? null,
        barcode: (r.barcode as string | null) ?? null,
        state: r.state as FoodState,
        per100g: { kcal: num(r.kcal), proteinG: num(r.protein_g), carbG: num(r.carb_g), fatG: num(r.fat_g) },
        portions: (r.portions as Portion[] | null) ?? [],
        isRecipe: !!r.is_recipe,
        sharedAt: r.shared_at as string,
      }))
    },
    review: (id, approve, why) => rpc('admin_review_food', { food: id, approve, why }),
    async reports() {
      const rows = await rpc<Record<string, unknown>[]>('admin_food_reports')
      return rows.map((r) => ({
        id: r.id as string,
        foodId: r.food_id as string,
        foodName: r.food_name as string,
        problem: r.problem as FoodProblem,
        note: (r.note as string | null) ?? null,
        createdAt: r.created_at as string,
        reporters: r.reporters as number,
      }))
    },
    closeReport: (id, fixed, why) => rpc('admin_close_food_report', { report: id, fixed, why }),
    async misses() {
      const rows = await rpc<Record<string, unknown>[]>('admin_food_misses', { days: 30 })
      return rows.map((r) => ({ q: r.q as string, times: r.times as number, lastAt: r.last_at as string }))
    },
    popularExercises: () => rpc<PopularExercise[]>('admin_popular_exercises'),
    async search(q) {
      const rows = await rpc<FoodRow[]>('search_foods', { q, lim: 20 })
      return rows.map(fromRow).filter((f) => f.source !== 'openFoodFacts')
    },
    edit: (id, fix, why) =>
      rpc('admin_edit_food', { food: id, new_name: fix.name, new_kcal: fix.kcal, new_protein: fix.proteinG, new_carb: fix.carbG, new_fat: fix.fatG, why }),
  }
}
