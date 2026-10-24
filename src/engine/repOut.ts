// The "reps left" check (spec T-082k, as in RP): once a block, the last set
// of one one-joint move per muscle goes as far as it can. Reps done show how
// well the person guesses reps left. Pure functions, no I/O.

/** Reps above the guess that mean the person stops too soon. */
export const REP_OUT_GAP = 3

/** Whether this exercise gets the check today: a one-joint move, the first
 * for its muscle today, week 2 or later of a hard block, and not done on it
 * since the block started. */
export function repOutDue(i: { week: number; deload: boolean; isolation: boolean; firstForMuscle: boolean; doneThisBlock: boolean }): boolean {
  return i.week >= 2 && !i.deload && i.isolation && i.firstForMuscle && !i.doneThisBlock
}

/** Reps done on the all-out set against the set before it: its reps plus
 * the reps left the person logged, or the week's aim when not logged. */
export function repOutCheck({ repsOut, repsBefore, rirBefore }: { repsOut: number; repsBefore: number; rirBefore: number }): { gap: number; why: string } {
  const gap = repsOut - (repsBefore + rirBefore)
  return {
    gap,
    why: gap >= REP_OUT_GAP ? 'You had more left than you thought. Try a little closer to failure.' : 'Good guess. Your reps left were about right.',
  }
}
