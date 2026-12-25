// The Progress ring (spec T-284): how far the person is from their goal weight.
// Pure: no I/O. Every result carries a plain-language reason.

export interface GoalRing {
  latestKg: number
  startedKg: number
  goalKg: number | null
  /** Kilograms still to go; null without a goal. */
  toGoKg: number | null
  /** Share of the way done, 0 to 1; 0 without a goal. */
  done: number
  reason: string
}

const r1 = (n: number) => Math.round(n * 10) / 10

export function goalRing(weighIns: readonly { date: string; kg: number }[], goalKg: number | null): GoalRing | null {
  if (!weighIns.length) return null
  let first = weighIns[0]
  let last = weighIns[0]
  for (const w of weighIns) {
    if (w.date < first.date) first = w
    if (w.date > last.date) last = w
  }
  if (!goalKg) {
    return { latestKg: last.kg, startedKg: first.kg, goalKg: null, toGoKg: null, done: 0, reason: 'Set a goal weight to see how far you have to go.' }
  }
  const toGo = r1(Math.abs(last.kg - goalKg))
  const whole = Math.abs(first.kg - goalKg)
  // Moving away from the goal counts as no progress, never as below zero.
  const movedRight = (first.kg - last.kg) * Math.sign(first.kg - goalKg)
  const done = whole === 0 ? 1 : Math.min(1, Math.max(0, movedRight / whole))
  const reason = toGo === 0 ? 'You reached your goal weight.' : `${toGo} kg to go from your latest weigh-in.`
  return { latestKg: last.kg, startedKg: first.kg, goalKg, toGoKg: toGo, done, reason }
}
