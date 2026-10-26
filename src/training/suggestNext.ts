// Next time's weight and reps, apart from the types so the main download
// does not carry the training engine.

import { assistedNext } from '../engine/assistedLoad'
import { beginnerLinear, breakLoad, nextLoad, type LoadDecision } from '../engine/training'
import type { Exercise } from './exercises'
import { daysBetween, workingSets, type PastSession } from './types'

/** Weight and reps for next time from the last sessions (double progression).
 * Logged reps left are compared with `targetRir`, the aim for this week.
 * After 10 or more days off before `today`, the start is lighter (T-082f).
 * Null when there is no history or no rep range to aim for. */
export function suggestNext(
  all: PastSession[],
  exercise: Exercise,
  repRange: [number, number],
  targetRir?: number,
  today?: string,
  /** For a beginner: `complete` when `all` holds every past workout of the exercise (T-082j). */
  beginner?: { complete: boolean },
): LoadDecision | null {
  const history = all.map((h) => ({ ...h, sets: workingSets(h.sets) })).filter((h) => h.sets.length)
  const last = history[0]
  if (!last || last.sets.length === 0) return null
  const top = Math.max(...last.sets.map((s) => s.weightKg))
  const topSets = last.sets.filter((s) => s.weightKg === top)
  const repsDone = topSets.map((s) => s.reps)
  if (exercise.assisted) {
    // Less help is progress, so the least help used counts as the top set (T-117).
    const help = Math.min(...last.sets.map((s) => s.weightKg))
    const helped = last.sets.filter((s) => s.weightKg === help)
    let misses = 0
    for (const h of history) {
      if (h.sets.some((s) => s.reps < repRange[0])) misses++
      else break
    }
    const daysOff = today ? daysBetween(last.performedOn, today) : 0
    return assistedNext({ help, repsDone: helped.map((s) => s.reps), repRange, increment: exercise.increment, missStreak: misses, daysOff })
  }
  // After 10 or more days off, start lighter instead (T-082f).
  const back = today ? breakLoad(top, Math.max(...repsDone), repRange, exercise.increment, daysBetween(last.performedOn, today)) : null
  if (back) return back
  let missStreak = 0
  for (const h of history) {
    if (h.sets.some((s) => s.reps < repRange[0])) missStreak++
    else break
  }
  // An all-out set says nothing about the reps left aimed for (T-082k).
  const first = history[history.length - 1]
  const linear =
    !!beginner &&
    !exercise.isolation &&
    beginnerLinear({
      daysSinceFirst: beginner.complete && today ? daysBetween(first.performedOn, today) : null,
      misses: history.map((h) => h.sets.some((s) => s.reps < repRange[0])),
    })
  return nextLoad({ weight: top, repsDone, repRange, increment: exercise.increment, missStreak, rirDone: topSets.map((s) => (s.tag === 'failure' ? null : s.rir)), targetRir, linear })
}
