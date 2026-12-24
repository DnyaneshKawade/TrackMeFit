// "Only 30 minutes today" (spec T-231). Keeps the first exercises of the
// plan, which put the main lifts first, at 2 hard sets each, until the time
// is used. Two hard sets keep most of the gain of more (Iversen 2021;
// Androulakis-Korakakis 2020). The plan and the weekly review do not change.
// Pure, no I/O.

/** Minutes the short workout fits in. */
export const SHORT_MINUTES = 30
/** About how long one working set takes, with its rest, in minutes. */
export const MINUTES_PER_SET = 2.5
/** Sets on each kept exercise. */
export const SHORT_SETS = 2

export interface Planned {
  exerciseId: string
  sets: number
}

export interface ShortDay {
  /** Exercises kept, with their sets for today. */
  kept: Map<string, number>
  /** Exercises left out today, in plan order. */
  dropped: string[]
  note: string
}

/** The plan for today in about 30 minutes. At least one exercise stays. */
export function shortDay(planned: Planned[], minutes = SHORT_MINUTES): ShortDay {
  let budget = Math.floor(minutes / MINUTES_PER_SET)
  const kept = new Map<string, number>()
  const dropped: string[] = []
  for (const p of planned) {
    const sets = Math.min(p.sets, SHORT_SETS)
    if (kept.size === 0 || sets <= budget) {
      kept.set(p.exerciseId, sets)
      budget -= sets
    } else dropped.push(p.exerciseId)
  }
  const left = dropped.length ? ` ${dropped.length} more ${dropped.length === 1 ? 'exercise waits' : 'exercises wait'} for next time.` : ''
  return { kept, dropped, note: `Only 30 minutes: main exercises first, ${SHORT_SETS} hard sets each.${left}` }
}
