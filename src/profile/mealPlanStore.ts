// Saved meal plans: memory for tests and offline, Supabase for real use.
// Row-level security lets only the person or their active coach read or
// write a plan.

import type { SupabaseClient } from '@supabase/supabase-js'
import type { MealPlan } from '../engine/mealPlan'
import { localDate, shiftDate } from '../log/types'

export interface SavedMealPlan {
  id: string
  plan: MealPlan
  picks: string[]
  createdAt: string
  /** Who saved it: the person or their coach (T-078). Empty if that account is gone. */
  createdBy: string | null
}

export interface MealPlanStore {
  latest(): Promise<SavedMealPlan | null>
  /** The plan in use on a past day: the last one saved on or before it (T-202). */
  forDate?(date: string): Promise<SavedMealPlan | null>
  /** Plans saved before, newest first, at most 30 (T-202). */
  history?(): Promise<SavedMealPlan[]>
  save(plan: MealPlan, picks: string[]): Promise<SavedMealPlan>
  /** Deletes the person's meal plan with its older versions (T-129). Coaches can't. */
  remove?(): Promise<void>
}

/** The local day a plan was saved, on the person's own clock. */
export const savedOn = (createdAt: string) => localDate(new Date(createdAt))
/** The first moment after a local day, as a timestamp for the database. */
const endOf = (date: string) => {
  const [y, m, d] = shiftDate(date, 1).split('-').map(Number)
  return new Date(y, m - 1, d).toISOString()
}
const HISTORY = 30

/** `by` is who saves; `rows` are plans saved before. */
export function memoryMealPlanStore(by: string | null = null, rows: SavedMealPlan[] = []): MealPlanStore {
  return {
    async latest() {
      return rows[rows.length - 1] ?? null
    },
    async forDate(date) {
      return rows.filter((r) => savedOn(r.createdAt) <= date).at(-1) ?? null
    },
    async history() {
      return [...rows].reverse().slice(0, HISTORY)
    },
    async save(plan, picks) {
      const row = { id: String(rows.length + 1), plan, picks, createdAt: new Date(rows.length).toISOString(), createdBy: by }
      rows.push(row)
      return row
    },
    async remove() {
      rows.length = 0
    },
  }
}

interface Row {
  id: string
  plan: MealPlan
  picks: string[]
  created_at: string
  created_by: string | null
}
const fromRow = (r: Row): SavedMealPlan => ({ id: r.id, plan: r.plan, picks: r.picks, createdAt: r.created_at, createdBy: r.created_by })

export function supabaseMealPlanStore(sb: SupabaseClient, userId: string): MealPlanStore {
  return {
    async latest() {
      const { data, error } = await sb
        .from('meal_plans')
        .select('id, plan, picks, created_at, created_by')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(1)
      if (error) throw error
      return data.length ? fromRow(data[0] as Row) : null
    },
    async forDate(date) {
      const { data, error } = await sb
        .from('meal_plans')
        .select('id, plan, picks, created_at, created_by')
        .eq('user_id', userId)
        .lt('created_at', endOf(date))
        .order('created_at', { ascending: false })
        .limit(1)
      if (error) throw error
      return data.length ? fromRow(data[0] as Row) : null
    },
    async history() {
      const { data, error } = await sb
        .from('meal_plans')
        .select('id, plan, picks, created_at, created_by')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(HISTORY)
      if (error) throw error
      return (data as Row[]).map(fromRow)
    },
    async save(plan, picks) {
      const { data, error } = await sb
        .from('meal_plans')
        .insert({ user_id: userId, plan, picks })
        .select('id, plan, picks, created_at, created_by')
        .single()
      if (error) throw error
      return fromRow(data as Row)
    },
    async remove() {
      const { error } = await sb.from('meal_plans').delete().eq('user_id', userId)
      if (error) throw error
    },
  }
}
