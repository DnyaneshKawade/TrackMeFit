// Water glasses for a day (spec T-144). One row a day; a day with no row
// starts at 0 glasses with the latest goal.

import type { SupabaseClient } from '@supabase/supabase-js'

export interface WaterCount {
  glasses: number
  goal: number
}

export interface WaterStore {
  day(date: string): Promise<WaterCount>
  save(date: string, w: WaterCount): Promise<void>
}

const START: WaterCount = { glasses: 0, goal: 8 }

/** The day's count, or 0 glasses with the goal of the latest earlier day. */
function dayFrom(rows: [string, WaterCount][], date: string): WaterCount {
  const latest = rows.filter(([d]) => d <= date).sort(([a], [b]) => b.localeCompare(a))[0]
  if (!latest) return { ...START }
  return latest[0] === date ? { ...latest[1] } : { glasses: 0, goal: latest[1].goal }
}

export function memoryWaterStore(init: Record<string, WaterCount> = {}): WaterStore {
  const days = new Map(Object.entries(init))
  return {
    async day(date) {
      return dayFrom([...days], date)
    },
    async save(date, w) {
      days.set(date, { ...w })
    },
  }
}

export function supabaseWaterStore(sb: SupabaseClient, userId: string): WaterStore {
  return {
    async day(date) {
      // One read: this day, or the latest day before it for the goal.
      const { data, error } = await sb.from('water_logs').select('logged_on, glasses, goal').eq('user_id', userId).lte('logged_on', date).order('logged_on', { ascending: false }).limit(1)
      if (error) throw error
      const row = data?.[0]
      return dayFrom(row ? [[row.logged_on, { glasses: row.glasses, goal: row.goal }]] : [], date)
    },
    async save(date, w) {
      const { error } = await sb.from('water_logs').upsert({ user_id: userId, logged_on: date, glasses: w.glasses, goal: w.goal, updated_at: new Date().toISOString() })
      if (error) throw error
    },
  }
}
