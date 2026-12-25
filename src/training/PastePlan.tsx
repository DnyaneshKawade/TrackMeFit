import { useMemo, useState } from 'react'
import { CARDIO } from './cardio'
import { allExercises } from './exercises'
import { matchExercises } from './importWorkouts'
import { preferBarbell, readPlanText } from './textPlan'
import type { PlanDay } from './types'

const EXAMPLE = 'Push day: bench press 4x8, overhead press 3x10\nLegs:\nSquat 4x6\nLeg press 3x10-12'

/** Paste a plan as text (T-288): read it, check what was found, then add the days. */
export function PastePlan({ onUse, onClose }: { onUse: (days: PlanDay[]) => void; onClose: () => void }) {
  const [text, setText] = useState('')
  const [read, setRead] = useState(false)
  const match = useMemo(() => preferBarbell((names: string[]) => matchExercises(names, allExercises(), CARDIO)), [])
  const result = useMemo(() => (read ? readPlanText(text, match) : null), [read, text, match])

  return (
    <section className="paste-plan" aria-label="Paste a plan">
      <label className="field">
        <span>Paste or type the plan. One exercise a line, like: Bench press 4x8.</span>
        <textarea
          rows={6}
          value={text}
          maxLength={5000}
          placeholder={EXAMPLE}
          onChange={(e) => {
            setText(e.target.value)
            setRead(false)
          }}
        />
      </label>
      {!result && (
        <div className="actions">
          <button className="primary small" disabled={!text.trim()} onClick={() => setRead(true)}>
            Read it
          </button>
          <button className="link" onClick={onClose}>Cancel</button>
        </div>
      )}
      {result && (
        <>
          <p role="status">{result.reason}</p>
          {result.unknown.length > 0 && <p className="muted">Not found: {result.unknown.join(', ')}.</p>}
          <div className="actions">
            {result.days.length > 0 && (
              <button className="primary small" onClick={() => onUse(result.days)}>
                Add these days
              </button>
            )}
            <button className="link" onClick={onClose}>Cancel</button>
          </div>
        </>
      )}
    </section>
  )
}
