// The journey bar under the greeting (spec T-159): Start, Learning your body,
// Steady progress, Goal. A tap shows why the person is at this step.

import { useState } from 'react'
import { JOURNEY, type Journey } from './engine/journey'

export function JourneyBar({ journey }: { journey: Journey }) {
  const [open, setOpen] = useState(false)
  return (
    <section className="journey" aria-label="Your journey">
      <button className="journey-bar" aria-expanded={open} onClick={() => setOpen(!open)}>
        <ol>
          {JOURNEY.map((step, k) => (
            <li key={step} className={k < journey.stage ? 'done' : k === journey.stage ? 'now' : undefined} aria-current={k === journey.stage ? 'step' : undefined}>
              {step}
            </li>
          ))}
        </ol>
      </button>
      {open && <p className="journey-why muted">{journey.reason}</p>}
    </section>
  )
}
