// Each person's own set numbers (spec T-046b). The starting numbers suit most
// people. After enough weeks, the person's own history moves them: the sets
// a muscle grew on lower its lowest, and the sets after which it got weaker
// set its top. Moves stay within 30% of the start (inferred). Pure, no I/O.

import { startOf } from './myo'
import { estimatedOneRepMax, type Landmarks, type Muscle, type Performance } from './training'
import { weekOf, type ExerciseInfo, type VolumeSession } from './volumeHistory'

export interface MuscleWeek {
  week: string
  sets: number
  /** Stronger, the same or weaker than the week before; null with nothing to compare. */
  change: Performance | null
}

/** Weeks of history needed before numbers move. */
export const LEARN_WEEKS = 8
/** Times a sign must show before it counts. */
const MRV_SIGNS = 2
const MEV_SIGNS = 3
const MOST_MOVE = 0.3

/** Each week's hard sets for a muscle and how its main lifts went, oldest first. */
export function muscleWeeks(sessions: VolumeSession[], muscle: Muscle, info: ExerciseInfo): MuscleWeek[] {
  const sets = new Map<string, number>()
  const best = new Map<string, Map<string, number>>()
  for (const s of sessions) {
    const week = weekOf(s.performedOn)
    for (const raw of s.sets) {
      const x = startOf(raw)
      if (x.tag === 'warmup' || x.tag === 'drop' || x.reps <= 0) continue
      const e = info(x.exerciseId)
      const n = e?.primary === muscle ? 1 : e?.secondary.includes(muscle) ? 0.5 : 0
      if (!n) continue
      sets.set(week, (sets.get(week) ?? 0) + n)
      if (e?.primary !== muscle || !e.load || x.weightKg <= 0) continue
      const byEx = best.get(week) ?? new Map<string, number>()
      byEx.set(x.exerciseId, Math.max(byEx.get(x.exerciseId) ?? 0, estimatedOneRepMax(x.weightKg, x.reps)))
      best.set(week, byEx)
    }
  }
  const weeks = [...sets.keys()].sort()
  const last = new Map<string, number>()
  return weeks.map((week) => {
    const changes: Performance[] = []
    for (const [id, now] of best.get(week) ?? []) {
      const before = last.get(id)
      if (before) changes.push(now / before > 1.01 ? 'up' : now / before < 0.99 ? 'down' : 'same')
      last.set(id, now)
    }
    const change: Performance | null = !changes.length ? null : changes.includes('down') ? 'down' : changes.includes('up') ? 'up' : 'same'
    return { week, sets: sets.get(week)!, change }
  })
}

const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b)
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2
}

export interface LearnedLandmarks {
  landmarks: Landmarks
  /** Plain words for each number that moved; empty when none did. */
  reasons: string[]
}

/** The person's own numbers for a muscle, from its weeks oldest first. */
export function learnLandmarks(name: string, weeks: MuscleWeek[], base: Landmarks): LearnedLandmarks {
  const out = { ...base }
  const reasons: string[] = []
  if (weeks.length < LEARN_WEEKS) return { landmarks: out, reasons }

  // Top: weaker two weeks in a row, after this many sets the week before.
  const tops: number[] = []
  for (let i = 2; i < weeks.length; i++) {
    if (weeks[i].change === 'down' && weeks[i - 1].change === 'down' && weeks[i - 2].change !== 'down') tops.push(weeks[i - 2].sets)
  }
  if (tops.length >= MRV_SIGNS) {
    const lo = Math.round(base.mrv * (1 - MOST_MOVE))
    const hi = Math.round(base.mrv * (1 + MOST_MOVE))
    const mrv = Math.max(base.mev + 4, lo, Math.min(hi, Math.round(median(tops))))
    if (mrv !== base.mrv) {
      out.mrv = mrv
      out.mavHigh = Math.max(out.mavLow, Math.min(base.mavHigh + (mrv - base.mrv), mrv - 2))
      reasons.push(`Your ${name} got weaker twice after about ${mrv} sets a week. So your top is now ${mrv}.`)
    }
  }

  // Lowest: it grew on this few sets more than once.
  const grew = weeks.filter((w) => w.change === 'up').map((w) => w.sets).sort((a, b) => a - b)
  if (grew.length >= MEV_SIGNS && base.mev > 0) {
    const mev = Math.max(base.mv, Math.round(base.mev * (1 - MOST_MOVE)), Math.round(grew[1]))
    if (mev < base.mev) {
      out.mev = mev
      reasons.push(`Your ${name} grew on just ${mev} sets a week. So your lowest is now ${mev}.`)
    }
  }
  return { landmarks: out, reasons }
}
