// Shareable result card (spec T-292). Pure, no I/O: the words a coach may
// share about a client's result, with no name or photo, and why.

import type { WeighIn } from './diet'

export interface ResultText {
  text: string
  reason: string
}

const weeksBetween = (a: string, b: string) => Math.max(1, Math.round((Date.parse(b) - Date.parse(a)) / (7 * 864e5)))

/** "Down 6.2 kg in 10 weeks with my Track Me Fit coach." or null when too small to share. */
export function resultText(weighIns: WeighIn[], workouts = 0): ResultText | null {
  if (weighIns.length < 2) return null
  const sorted = [...weighIns].sort((a, b) => a.date.localeCompare(b.date))
  const first = sorted[0]
  const last = sorted[sorted.length - 1]
  const change = Math.round((last.kg - first.kg) * 10) / 10
  if (Math.abs(change) < 1) return null
  const weeks = weeksBetween(first.date, last.date)
  const dir = change < 0 ? 'Down' : 'Up'
  const lines = [`${dir} ${Math.abs(change)} kg in ${weeks} ${weeks === 1 ? 'week' : 'weeks'} with my Track Me Fit coach.`]
  if (workouts > 0) lines.push(`${workouts} workouts done.`)
  return {
    text: lines.join(' '),
    reason: 'From the first and latest weigh-in. No name or photo.',
  }
}
