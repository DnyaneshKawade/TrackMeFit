// Welcome back (spec T-151): a kind note after 2 quiet days, a comeback win
// when the person returns, and a fresh start on Monday, the 1st or their
// birthday. Never a list of missed days, never lower targets. Pure, no I/O.

import type { Win } from './wins'
import type { SlipPlan } from '../profile/types'

export interface WelcomeInput {
  today: string
  /** The last day before today with food or a workout; null if none was found. */
  lastActive: string | null
  /** True for someone who has used the app before, even long ago. */
  usedBefore: boolean
  /** Food or a workout logged today. */
  activeToday: boolean
  /** Monday of this week. */
  weekStart: string
  birthDate: string | null
  /** Their own plan for a missed day, from setup (T-147). */
  slipPlan?: SlipPlan | null
}

/** The kind note, in the person's own plan when they gave one (T-147). */
const QUIET: Record<SlipPlan | 'none', string> = {
  none: 'No stress. Log one thing today and you are back.',
  next_meal: 'No stress. You said you would log your next meal.',
  next_day: 'No stress. You said you would start fresh. Today is that day.',
  from_memory: 'No stress. You said you would add the missed day from memory.',
}

/** Quiet days in a row before the kind note. */
export const QUIET_DAYS = 2

const dayNumber = (d: string) => Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10))) / 86400000

/** The note to show today, or null. Each id shows once. */
export function welcomeBack(i: WelcomeInput): Win | null {
  if (!i.usedBefore) return null
  const quiet = i.lastActive ? dayNumber(i.today) - dayNumber(i.lastActive) - 1 : Infinity
  // People who are doing well get nothing here: no reset for them.
  if (quiet < QUIET_DAYS) return null
  const since = i.lastActive ?? 'long-ago'
  if (i.activeToday) return { id: `back-${since}`, message: 'Welcome back! Coming back is the real skill. 🎉' }
  if (i.birthDate?.slice(5) === i.today.slice(5))
    return { id: `fresh-birthday-${i.today}`, message: 'Happy birthday! A new year is a fresh start. Log one thing today?' }
  if (i.today.endsWith('-01')) return { id: `fresh-month-${i.today}`, message: 'New month, fresh start. Want to begin again today?' }
  if (i.today === i.weekStart) return { id: `fresh-week-${i.today}`, message: 'New week, fresh start. Want to begin again today?' }
  return { id: `quiet-${since}`, message: QUIET[i.slipPlan ?? 'none'] }
}

/** The last active day from food days and workout days, before today. */
export function lastActiveDay(today: string, days: Iterable<string>): string | null {
  let last: string | null = null
  for (const d of days) if (d < today && (!last || d > last)) last = d
  return last
}

/** Used before today: food on an earlier first day, or an active day before
 * today. A brand-new person on their first day has not used it before. */
export function usedBeforeToday(today: string, firstFoodDay: string | null, lastActive: string | null): boolean {
  return (!!firstFoodDay && firstFoodDay < today) || lastActive !== null
}
