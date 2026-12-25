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
        <strong>{durationText(Math.max(0, Math.floor((endedAt - start) / 1000)))}</strong>
        <small>✓ Done</small>
      </p>
    )
  }
  // Before the first set the tile waits at 0:00; it is not a timer yet.
  if (ticking === null)
    return (
      <p className="muted workout-clock idle">
        <strong>0:00</strong>
        <small>The clock starts with your first set.</small>
      </p>
    )
  return (
    <p className="muted workout-clock" role="timer" aria-label="Workout time">
      <strong>{durationText(ticking)}</strong>
      <small>Workout time</small>
    </p>
  )
}
