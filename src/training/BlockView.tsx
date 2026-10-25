// Block controls (spec T-109): how many hard weeks a block has, ending a
// block early, and starting the next block with optional exercise swaps.
// Been sick? gives advice and the matching step (T-046a). Exercises with no
// gains this block are ticked to swap (T-046a).

import { useEffect, useState } from 'react'
import { freshPicks } from '../engine/freshExercises'
import { sickAdvice, type SickWhere } from '../engine/sickDays'
import { shiftDate } from '../log/types'
import { exerciseById } from './exercises'
import { applySwaps, blockBests, HARD_WEEK_CHOICES, isDeloadWeek, nextBlockSwaps, weekLabel } from './progression'
import type { Plan, WorkoutStore } from './types'

export function BlockView({ store, plan, today, week, onDone }: { store: WorkoutStore; plan: Plan; today: string; week: number; onDone: () => void }) {
  const [hardWeeks, setHardWeeks] = useState(plan.hardWeeks ?? 4)
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  // Every plan exercise with a similar one to swap to, offered once each.
  const ids = [...new Set(plan.days.flatMap((d) => d.exercises.map((e) => e.exerciseId)))]
  const options = nextBlockSwaps(plan, ids)
  const [reasons, setReasons] = useState<Map<string, string>>(new Map())
  const [sick, setSick] = useState<{ stillSick: boolean | null; where: SickWhere | null; days: string } | null>(null)
  const light = isDeloadWeek(week, plan.hardWeeks ?? 4)
  const advice =
    sick && sick.stillSick !== null && sick.where && (sick.stillSick || sick.days.trim())
      ? sickAdvice({ stillSick: sick.stillSick, where: sick.where, daysMissed: Number(sick.days) || 0, lightWeek: light })
      : null

  // One read of this block's workouts. Without it, nothing is ticked.
  const idsKey = ids.join(',')
  useEffect(() => {
    let live = true
    const from = plan.blockStartedOn ?? shiftDate(today, -42)
    store
      .sessionsBetween(from, today)
      .then((sessions) => {
        if (!live) return
        const picks = freshPicks(blockBests(sessions, idsKey.split(',')))
        setReasons(new Map(picks.map((p) => [p.id, p.reason])))
        setPicked(new Set(picks.map((p) => p.id)))
      })
      .catch(() => {})
    return () => {
      live = false
    }
  }, [store, plan.blockStartedOn, today, idsKey])

  const act = async (fn: () => Promise<unknown>) => {
    setBusy(true)
    setError(null)
    try {
      await fn()
      onDone()
    } catch {
      setError('Couldn’t save. Check your connection and try again.')
      setBusy(false)
    }
  }
  const toggle = (id: string, on: boolean) =>
    setPicked((p) => {
      const next = new Set(p)
      if (on) next.add(id)
      else next.delete(id)
      return next
    })

  return (
    <section className="sheet block" aria-label="Training block">
      <header className="sheet-head">
        <h2>{plan.name}: block</h2>
        <button className="link" onClick={onDone}>Close</button>
      </header>
      {error && <p className="error" role="alert">{error}</p>}
      <p>Now: {weekLabel(week, plan.hardWeeks ?? 4)}.</p>

      <h3>Hard weeks</h3>
      <p className="muted">A light week comes after these. Most people do 4 to 6.</p>
      <div className="choice" role="group" aria-label="Hard weeks before the light week">
        {HARD_WEEK_CHOICES.map((n) => (
          <button key={n} aria-pressed={hardWeeks === n} onClick={() => setHardWeeks(n)}>{n}</button>
        ))}
      </div>
      {hardWeeks !== (plan.hardWeeks ?? 4) && (
        <button className="secondary" disabled={busy} onClick={() => act(() => store.savePlan({ ...plan, hardWeeks }))}>
          Save {hardWeeks} hard weeks
        </button>
      )}

      <h3>Been sick?</h3>
      {!sick ? (
        <button className="secondary" onClick={() => setSick({ stillSick: null, where: null, days: '' })}>I was sick</button>
      ) : (
        <section aria-label="Been sick">
          <div className="choice" role="group" aria-label="Still sick today?">
            <span>Still sick today?</span>
            <button aria-pressed={sick.stillSick === true} onClick={() => setSick({ ...sick, stillSick: true })}>Yes</button>
            <button aria-pressed={sick.stillSick === false} onClick={() => setSick({ ...sick, stillSick: false })}>No, I’m well</button>
          </div>
          <div className="choice" role="group" aria-label="What did you have?">
            <span>What did you have?</span>
            <button aria-pressed={sick.where === 'head'} onClick={() => setSick({ ...sick, where: 'head' })}>Only nose or throat</button>
            <button aria-pressed={sick.where === 'body'} onClick={() => setSick({ ...sick, where: 'body' })}>Fever, cough, stomach or aches</button>
          </div>
          {sick.stillSick === false && (
            <label className="field">
              <span>Days of training missed</span>
              <input aria-label="Days of training missed" inputMode="numeric" value={sick.days} onChange={(e) => setSick({ ...sick, days: e.target.value })} />
            </label>
          )}
          {advice && (
            <p className="info" role="status" aria-label="Sick advice">
              {advice.reason}
            </p>
          )}
          {advice?.action === 'light' && (
            <button className="primary" disabled={busy} onClick={() => act(() => store.startBlock(plan.id!, shiftDate(today, 7)))}>
              Light week now
            </button>
          )}
          {advice?.action === 'restart' && <p className="muted">Use “Start next block” below.</p>}
          <p className="muted">This is not medical advice. See a doctor if you feel very unwell.</p>
        </section>
      )}

      {!light && (
        <>
          <h3>End this block early</h3>
          <p className="muted">Tired or sore for days? Take the light week now. The next block starts a week later.</p>
          <button className="secondary" disabled={busy} onClick={() => act(() => store.startBlock(plan.id!, shiftDate(today, 7)))}>
            Light week now
          </button>
        </>
      )}

      <h3>Start the next block</h3>
      <p className="muted">Starts again at week 1 today, with the same plan. You can swap some exercises for similar ones.</p>
      {options.length > 0 && (
        <ul className="review-list">
          {options.map((s) => (
            <li key={s.from}>
              <label className="pain">
                <input type="checkbox" checked={picked.has(s.from)} onChange={(e) => toggle(s.from, e.target.checked)} /> Swap{' '}
                {exerciseById.get(s.from)?.name} for {exerciseById.get(s.to!)?.name}
              </label>
              {reasons.get(s.from) && <p className="muted">{reasons.get(s.from)}</p>}
            </li>
          ))}
        </ul>
      )}
      <button
        className="primary"
        disabled={busy}
        onClick={() =>
          act(async () => {
            const swaps = options.filter((s) => picked.has(s.from))
            if (swaps.length) await store.savePlan(applySwaps(plan, swaps))
            await store.startBlock(plan.id!, today)
          })
        }
      >
        Start next block
      </button>
    </section>
  )
}
