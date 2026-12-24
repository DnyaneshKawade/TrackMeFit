// "Next up" on Today (spec T-267): the one thing to do now, with one tap.

import { useState } from 'react'
import type { NextUp } from '../engine/nextUp'

export function NextUpCard({
  next,
  onUsual,
  onAdd,
  onWorkout,
  onWeigh,
}: {
  next: NextUp
  /** Logs the usual foods for the card's meal. */
  onUsual?: () => Promise<void>
  onAdd: () => void
  onWorkout?: () => void
  onWeigh?: () => void
}) {
  const [busy, setBusy] = useState(false)
  const usual = next.kind === 'meal' && next.title.startsWith('Your usual') && onUsual
  const action =
    next.kind === 'meal'
      ? usual
        ? { label: busy ? 'Adding…' : 'Log it', run: async () => {
            setBusy(true)
            try {
              await onUsual()
            } finally {
              setBusy(false)
            }
          } }
        : { label: 'Add', run: onAdd }
      : next.kind === 'workout' && onWorkout
        ? { label: 'Start', run: onWorkout }
        : next.kind === 'weigh' && onWeigh
          ? { label: 'Weigh in', run: onWeigh }
          : null
  return (
    <section className={`next-up ${next.kind}`} aria-label="Next up">
      <div>
        <p className="next-label">Next up</p>
        <h3>{next.title}</h3>
        <p className="muted">{next.reason}</p>
      </div>
      {action && (
        <div className="next-actions">
          <button className="primary" disabled={busy} onClick={() => void action.run()}>
            {action.label}
          </button>
          {usual && (
            <button className="link" onClick={onAdd}>
              Something else
            </button>
          )}
        </div>
      )}
    </section>
  )
}
