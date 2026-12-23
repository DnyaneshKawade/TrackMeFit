// The workout clock (spec T-116).

import { useEffect, useState } from 'react'
import { durationText } from '../engine/cardio'
import { markStart, readStart, useElapsed } from './workoutClock'

/** `setCount` is the sets logged so far; `startedEmpty` is true when this
 * view opened before any set, so the first set here starts the clock.
 * `endedAt` is when Done was tapped; the clock then stays still (T-196). */
export function WorkoutClock({
  sessionId,
  setCount,
  startedEmpty,
  endedAt = null,
}: {
  sessionId: string
  setCount: number
  startedEmpty: boolean
  endedAt?: number | null
}) {
  const [start, setStart] = useState(() => readStart(sessionId))
  useEffect(() => {
    if (start === null && startedEmpty && setCount > 0) setStart(markStart(sessionId, Date.now()))
  }, [start, startedEmpty, setCount, sessionId])
  const ticking = useElapsed(endedAt === null ? start : null)
  if (start !== null && endedAt !== null) {
    return (
      <p className="muted workout-clock" role="timer" aria-label="Workout time">
        ✓ Done in {durationText(Math.max(0, Math.floor((endedAt - start) / 1000)))}
      </p>
    )
  }
  if (ticking === null) return null
  return (
    <p className="muted workout-clock" role="timer" aria-label="Workout time">
      ⏱ {durationText(ticking)}
    </p>
  )
}
