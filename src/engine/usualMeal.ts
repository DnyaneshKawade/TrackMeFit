// Your usual meal (spec T-191): when the person ate the same foods for a
// meal on several days, offer them again in one tap. Built from their own
// log only. Pure, no I/O, with a plain reason. Nothing is logged by itself.

import type { LogEntry, Meal } from '../log/types'

/** Days with the same foods before we call it usual. */
export const USUAL_DAYS = 3
/** The days we look back over, newest first. */
const LOOK_BACK_DAYS = 14
/** The most foods a usual meal can have. */
const MAX_FOODS = 6

export interface UsualMeal {
  /** The newest day's entries for that meal, to log again. */
  entries: LogEntry[]
  days: number
  reason: string
}

const keyOf = (e: LogEntry) => (e.grams === null ? `quick:${e.foodName.toLowerCase()}` : e.foodId)

/** The foods the person ate for this meal on 3 or more of their last 14
 * logged days, as the same set. Today and quick adds with no name are left out. */
export function usualMeal(recent: LogEntry[], meal: Meal, today: string, mealName: string): UsualMeal | null {
  const byDay = new Map<string, LogEntry[]>()
  for (const e of recent) {
    if (e.meal !== meal || e.loggedOn >= today || e.planItem) continue
    const list = byDay.get(e.loggedOn)
    if (list) list.push(e)
    else byDay.set(e.loggedOn, [e])
  }
  const days = [...byDay.keys()].sort().reverse().slice(0, LOOK_BACK_DAYS)
  const sets = new Map<string, { count: number; newest: string }>()
  for (const d of days) {
    const list = byDay.get(d)!
    if (list.length > MAX_FOODS) continue
    const key = [...new Set(list.map(keyOf))].sort().join('|')
    const seen = sets.get(key)
    if (seen) seen.count++
    else sets.set(key, { count: 1, newest: d })
  }
  let best: { key: string; count: number; newest: string } | null = null
  for (const [key, v] of sets) if (!best || v.count > best.count || (v.count === best.count && v.newest > best.newest)) best = { key, ...v }
  if (!best || best.count < USUAL_DAYS) return null
  const entries = byDay.get(best.newest)!
  return { entries, days: best.count, reason: `You had this for ${mealName.toLowerCase()} on ${best.count} recent days.` }
}
