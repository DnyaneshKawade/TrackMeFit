// The kind weekly count on the Food tab (spec T-101c): days with food logged
// this week, Monday to today. Pure functions, no I/O.

import { shiftDate, type Meal } from './types'

/** The Monday on or before a date (YYYY-MM-DD). */
export function weekStart(date: string): string {
  const [y, m, d] = date.split('-').map(Number)
  const day = new Date(y, m - 1, d).getDay() // 0 is Sunday
  return shiftDate(date, -((day + 6) % 7))
}

/** Days with food logged this week. Earlier days come from the store; today from the open day. */
export function daysLogged(earlier: Iterable<string>, today: string, todayLogged: boolean): number {
  const from = weekStart(today)
  const days = new Set<string>()
  for (const d of earlier) if (d >= from && d < today) days.add(d)
  return days.size + (todayLogged ? 1 : 0)
}

/** The meal the "Add food" button picks by the time (T-101d): breakfast
 * before 11, lunch before 4 pm, snacks before 7 pm, then dinner. */
export function mealNow(now: Date): Meal {
  const h = now.getHours()
  return h < 11 ? 'breakfast' : h < 16 ? 'lunch' : h < 19 ? 'snacks' : 'dinner'
}

/** Kind streaks (spec T-141): missed days this many a week are free rest days. */
export const FREE_REST_DAYS = 2

/** done: food or a workout. rest: a planned rest day or a free one. open:
 * nothing yet, today included. later: still to come. */
export type DayMark = 'done' | 'rest' | 'open' | 'later'

export interface KindWeek {
  days: { date: string; mark: DayMark }[]
  /** Days done plus rest days. Never goes down as the week goes on. */
  count: number
  /** The plain line shown under the dots. */
  line: string
}

/** This week, Monday to Sunday. A day counts with food or a workout. A day
 * skipped on purpose in the plan is a planned rest day and counts. Up to 2
 * other past days count as free rest days. Today is never missed: there is
 * still time. Nothing here is a sad message. Days before the person's first
 * day (since) are not rest days: they had not started yet. */
export function kindWeek(today: string, active: ReadonlySet<string>, planned: ReadonlySet<string>, since?: string): KindWeek {
  const monday = weekStart(today)
  let free = FREE_REST_DAYS
  const days = Array.from({ length: 7 }, (_, k) => {
    const date = shiftDate(monday, k)
    let mark: DayMark
    if (date > today) mark = 'later'
    else if (active.has(date)) mark = 'done'
    else if (planned.has(date)) mark = 'rest'
    else if (date < today && free > 0 && !(since && date < since)) {
      free--
      mark = 'rest'
    } else mark = 'open'
    return { date, mark }
  })
  const count = days.filter((d) => d.mark === 'done' || d.mark === 'rest').length
  const rested = days.some((d) => d.mark === 'rest')
  const line = count >= 7 ? 'A full week. Well done.' : rested ? `${count} of 7 days this week. Rest days count too.` : `${count} of 7 days logged this week.`
  return { days, count, line }
}
