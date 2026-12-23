// Days with a meal plan but nothing logged (T-203), so the person can catch
// up in two taps: open the day, then "Ate the whole plan". Pure, no I/O.

import { shiftDate } from './types'

/** How many days back the catch-up card looks. */
export const MISSED_BACK = 3

/** Days from the plan's start, at most 3 back, before today, with nothing logged. Oldest first. */
export function missedDays(today: string, planFrom: string, logged: ReadonlySet<string>): string[] {
  const out: string[] = []
  for (let i = MISSED_BACK; i >= 1; i--) {
    const d = shiftDate(today, -i)
    if (d >= planFrom && !logged.has(d)) out.push(d)
  }
  return out
}

const weekday = (date: string) => new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'long' })

/** "You didn’t log Saturday and Sunday." */
export function missedText(days: string[]): string {
  const names = days.map(weekday)
  const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0]
  return `You didn’t log ${list}. Ate the plan? Open the day and tap “Ate the whole plan”.`
}

export { weekday as missedDayName }
