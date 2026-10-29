// Days since each muscle was last trained (Fitbod-style recovery hint, T-176).
// Only a hint when adding an exercise; it never changes the plan. Pure, no I/O.

import type { Muscle } from './training'

/** Days since each main muscle's latest workout before today. Skipped
 * workouts and today's own workout are left out. */
export function daysSinceTrained(
  workouts: { performedOn: string; exerciseIds: string[]; skipped?: unknown }[],
  primaryOf: (id: string) => Muscle | undefined,
  today: string,
): Map<Muscle, number> {
  const last = new Map<Muscle, string>()
  for (const w of workouts) {
    if (w.skipped || w.performedOn >= today) continue
    for (const id of w.exerciseIds) {
      const m = primaryOf(id)
      if (m && (last.get(m) ?? '') < w.performedOn) last.set(m, w.performedOn)
    }
  }
  const day = (d: string) => Date.parse(d + 'T00:00:00Z') / 86_400_000
  return new Map([...last].map(([m, d]) => [m, Math.round(day(today) - day(d))]))
}

/** The hint in plain words. No days: not trained in the period read. */
export function lastTrainedText(name: string, days: number | undefined, period: number): string {
  if (days === undefined) return `You haven’t trained ${name} in the last ${period} days. It is well rested.`
  if (days === 1) return `You trained ${name} yesterday. It may still be tired.`
  return `You trained ${name} ${days} days ago.${days >= 3 ? ' It should be rested.' : ''}`
}
