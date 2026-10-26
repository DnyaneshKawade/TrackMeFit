// Fresh exercises at a new block (spec T-046a). An exercise that gave no
// gains all block is the first to swap; the rest stay, so the person can
// still see progress. At most a third change at once. Pure, no I/O.

export interface ExerciseBlock {
  id: string
  name: string
  /** Workouts with this exercise in the block. */
  sessions: number
  /** Best estimated one-rep max at the start and the end of the block; 0 when unknown. */
  firstBest: number
  lastBest: number
}

export interface FreshPick {
  id: string
  reason: string
}

/** Fewer workouts than this don't show a trend. */
export const FRESH_MIN_SESSIONS = 4
/** Gains under 1% over a block count as none, like a weekly review. */
const NO_GAIN = 1.01

/** Exercises to swap at the start of the next block, the least gain first. */
export function freshPicks(list: ExerciseBlock[]): FreshPick[] {
  const most = Math.ceil(list.length / 3)
  return list
    .filter((e) => e.sessions >= FRESH_MIN_SESSIONS && e.firstBest > 0 && e.lastBest / e.firstBest < NO_GAIN)
    .sort((a, b) => a.lastBest / a.firstBest - b.lastBest / b.firstBest)
    .slice(0, most)
    .map((e) => ({ id: e.id, reason: `No gains on ${e.name} this block. A new exercise can help you grow again.` }))
}
