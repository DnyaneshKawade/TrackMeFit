// A tapped point on a workout graph (spec T-170): its value drawn by the dot,
// and a button to open that day's workout. The day is read only when tapped.

import { useState } from 'react'
import type { Session, WorkoutStore } from './types'

/** The value above a tapped dot, kept inside the chart at the edges. */
export function PointLabel({ x, y, width, text }: { x: number; y: number; width: number; text: string }) {
  const anchor = x < width * 0.15 ? 'start' : x > width * 0.85 ? 'end' : 'middle'
  const above = y > 18
  return (
    <text x={x} y={above ? y - 10 : y + 20} textAnchor={anchor} className="dot-label" aria-hidden="true">
      {text}
    </text>
  )
}

/** Hit areas bigger than the dots, so a finger can tap them. */
export const HIT_R = 14

/** Opens the workout on a day; with more than one, the first with sets. */
export function GoToDay({ store, date, label, onOpen }: { store: WorkoutStore; date: string; label: string; onOpen: (s: Session) => void }) {
  const [error, setError] = useState<string | null>(null)
  const open = async () => {
    setError(null)
    try {
      const day = (await store.sessionsOn(date)).filter((s) => !s.skipped)
      const s = day.find((x) => x.sets.length) ?? day[0]
      if (!s) return setError('This workout is gone.')
      onOpen(s)
    } catch {
      setError('Couldn’t open it. Check your connection.')
    }
  }
  return (
    <>
      <button className="secondary go-to-day" onClick={() => void open()}>{label}</button>
      {error && <small className="error" role="alert">{error}</small>}
    </>
  )
}
