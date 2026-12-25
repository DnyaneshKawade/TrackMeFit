// Numbers for the Workouts tiles (spec T-284): workouts done this week.
// Pure: no I/O.

import { weekStart } from '../log/week'
import type { SessionSummary } from './types'

/** Workouts done from Monday to today; skipped days do not count. */
export function doneThisWeek(workouts: readonly SessionSummary[], today: string): number {
  const from = weekStart(today)
  let count = 0
  for (const w of workouts) {
    if (w.skipped || w.performedOn < from || w.performedOn > today) continue
    count++
  }
  return count
}
