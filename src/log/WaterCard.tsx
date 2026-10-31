// The water card on the Food tab (spec T-144): tap to add a glass, with a
// simple goal the person can change.

import { useEffect, useRef, useState } from 'react'
import { clampGlasses, MAX_GOAL, MIN_GOAL, waterLine } from '../engine/water'
import type { WaterCount, WaterStore } from './water'

const GOALS = Array.from({ length: MAX_GOAL - MIN_GOAL + 1 }, (_, k) => MIN_GOAL + k)

export function WaterCard({ store, date, limitFluids }: { store: WaterStore; date: string; limitFluids: boolean }) {
  const [count, setCount] = useState<WaterCount | null>(null)
  const [error, setError] = useState('')
  const [why, setWhy] = useState(false)
  const [goalOpen, setGoalOpen] = useState(false)
  // Saves go one after another, so a quick double tap can't land out of order.
  const saving = useRef<Promise<void>>(Promise.resolve())

  useEffect(() => {
    setCount(null)
    setError('')
    let live = true
    store.day(date).then(
      (c) => live && setCount(c),
      () => live && setError('Couldn’t load water. Check your connection.'),
    )
    return () => {
      live = false
    }
  }, [store, date])

  if (!count) return error ? <p className="error" role="alert">{error}</p> : null
  const change = (next: WaterCount) => {
    const before = count
    setCount(next)
    setError('')
    saving.current = saving.current.then(() =>
      store.save(date, next).catch(() => {
        setCount(before)
        setError('Couldn’t save. Check your connection and try again.')
      }),
    )
  }
  const w = waterLine({ ...count, limitFluids })
  return (
    <section className="water" aria-label="Water">
      <h3>Water</h3>
      <p role="status">{w.line}</p>
      {limitFluids ? (
        <p className="muted">{w.reason}</p>
      ) : (
        <>
          <span className="water-glasses" aria-hidden="true">
            {Array.from({ length: Math.max(count.goal, count.glasses) }, (_, k) => (
              <span key={k} className={k < count.glasses ? 'glass full' : 'glass'} />
            ))}
          </span>
          <button className="link" aria-expanded={why} onClick={() => setWhy(!why)}>
            Why this goal?
          </button>
          {why && <p className="muted">{w.reason}</p>}
        </>
      )}
      <div className="water-buttons">
        <button className="secondary" aria-label="One glass less" disabled={count.glasses === 0} onClick={() => change({ ...count, glasses: clampGlasses(count.glasses - 1) })}>
          −
        </button>
        <button className="primary" aria-label="Add a glass" onClick={() => change({ ...count, glasses: clampGlasses(count.glasses + 1) })}>
          + 1 glass
        </button>
        {!limitFluids && (
          <button className="link" aria-expanded={goalOpen} onClick={() => setGoalOpen(!goalOpen)}>
            Change goal
          </button>
        )}
      </div>
      {goalOpen && (
        <label>
          Daily goal
          <select value={count.goal} onChange={(e) => change({ ...count, goal: Number(e.target.value) })}>
            {GOALS.map((g) => (
              <option key={g} value={g}>
                {g} glasses
              </option>
            ))}
          </select>
        </label>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  )
}
