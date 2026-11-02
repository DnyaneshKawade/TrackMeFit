// Patterns in your logs (spec T-192): a few plain facts from the last 4
// weeks of food and 8 weeks of workouts. Shown only when there is one.

import { useEffect, useState } from 'react'
import { patterns, type Pattern } from '../engine/patterns'
import { shiftDate, type LogStore } from '../log/types'
import type { SessionSummary } from '../training/types'

export function Patterns({
  log,
  workouts,
  today,
}: {
  log?: LogStore
  /** Workouts in a date range, both days included. */
  workouts?: (from: string, to: string) => Promise<SessionSummary[]>
  today: string
}) {
  const [found, setFound] = useState<Pattern[] | null>(null)
  useEffect(() => {
    let live = true
    // Two reads in all: 4 weeks of food and 8 weeks of workouts.
    const food = log?.listRange ? log.listRange(shiftDate(today, -28), shiftDate(today, -1)) : Promise.resolve([])
    const done = workouts ? workouts(shiftDate(today, -56), shiftDate(today, -1)) : Promise.resolve([])
    Promise.all([food, done]).then(
      ([f, w]) => live && setFound(patterns(f, w.filter((x) => x.skipped || x.exerciseIds.length), today)),
      () => live && setFound([]),
    )
    return () => {
      live = false
    }
  }, [log, workouts, today])
  if (!found?.length) return null
  return (
    <section aria-label="Patterns" className="patterns">
      <h3>Patterns</h3>
      <p className="muted">Facts from your own logs. Use them if they help.</p>
      <ul className="weigh-list">
        {found.map((p) => (
          <li key={p.id}>
            <span>
              {p.text} <span className="muted">{p.basis}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}
