// "Bring in workouts" (spec T-045): pick a CSV file from Strong, Hevy or
// FitNotes, check what we found, then save it all in a few writes. Days that
// already have a workout are left out, so the same file twice adds nothing.

import { useEffect, useMemo, useState } from 'react'
import type { Muscle } from '../engine/training'
import { CARDIO } from './cardio'
import type { ExerciseLibrary } from './ExercisePicker'
import { allExercises, MUSCLE_NAMES, type NewExercise } from './exercises'
import { APP_NAMES, guessExercise, matchExercises, readExport, workoutsToSave } from './importWorkouts'
import type { WorkoutStore } from './types'

/** Bigger files are not workout exports. */
const MAX_FILE_BYTES = 20 * 1024 * 1024

const MUSCLES = Object.keys(MUSCLE_NAMES) as Muscle[]
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`
/** Each name's id: ours, or the own exercise saved for it. */
const idsFor = (names: string[], matched: Map<string, string | null>, saved: Map<string, string>) =>
  new Map(names.map((n) => [n, matched.get(n) ?? saved.get(n)]).filter((x): x is [string, string] => !!x[1]))

/** A file's text; FileReader also works on older phones. */
const readText = (file: Blob) =>
  new Promise<string>((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(String(r.result ?? ''))
    r.onerror = () => reject(r.error)
    r.readAsText(file)
  })

const shortDate = (iso: string) => new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })

export function ImportWorkouts({ store, library, onClose }: { store: WorkoutStore; library?: ExerciseLibrary; onClose: () => void }) {
  const [text, setText] = useState<string | null>(null)
  const [unit, setUnit] = useState<'kg' | 'lb'>('kg')
  const [muscles, setMuscles] = useState<Map<string, Muscle>>(new Map())
  const [taken, setTaken] = useState<Set<string> | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<string | null>(null)

  const read = useMemo(() => (text === null ? null : readExport(text, unit)), [text, unit])
  const names = useMemo(() => [...new Set(read?.workouts.flatMap((w) => w.sets.map((s) => s.exercise)) ?? [])], [read])
  const matched = useMemo(() => matchExercises(names, allExercises(), CARDIO), [names])
  // Names we don't know become the person's own exercises, if they can have them.
  const fresh = useMemo(() => {
    if (!library) return []
    const category = new Map(read?.workouts.flatMap((w) => w.sets.map((s) => [s.exercise, s.category] as const)) ?? [])
    return names.filter((n) => !matched.get(n)).map((n) => guessExercise(n, category.get(n)))
  }, [names, matched, library, read])

  const first = read?.workouts[0]?.date
  const last = read?.workouts.at(-1)?.date
  useEffect(() => {
    if (!first || !last) return
    let live = true
    setTaken(null)
    const dates = store.workoutDates ? store.workoutDates(first, last) : Promise.resolve(new Set<string>())
    dates.then(
      (d) => live && setTaken(d),
      () => live && setError('Couldn’t check your workouts. Check your connection.'),
    )
    return () => {
      live = false
    }
  }, [store, first, last])

  // Counts for the check step; new exercises get stand-in ids until saved.
  const plan = useMemo(
    () => (read && taken ? workoutsToSave(read, idsFor(names, matched, new Map(fresh.map((e) => [e.name, `new:${e.name}`]))), taken) : null),
    [read, taken, names, matched, fresh],
  )

  const pick = async (input: HTMLInputElement) => {
    const file = input.files?.[0]
    input.value = ''
    setError(null)
    setDone(null)
    if (!file) return
    if (file.size > MAX_FILE_BYTES) return setError('This file is too big. Pick the CSV export file.')
    let t: string
    try {
      t = await readText(file)
    } catch {
      return setError('Couldn’t open this file. Try again.')
    }
    if (!readExport(t)) {
      setText(null)
      return setError('We can’t read this file. Pick a CSV export from Strong, Hevy or FitNotes.')
    }
    setMuscles(new Map())
    setText(t)
  }

  const bringIn = async () => {
    if (!read || !taken || !store.importWorkouts) return
    setBusy(true)
    setError(null)
    try {
      const list: NewExercise[] = fresh.map((e) => ({ name: e.name, primary: muscles.get(e.name) ?? e.primary, equipment: e.equipment, isolation: e.isolation }))
      const made = !list.length || !library ? [] : library.addCustomMany ? await library.addCustomMany(list) : await Promise.all(list.map((e) => library.addCustom(e)))
      const saved = new Map(made.map((e, i) => [fresh[i].name, e.id]))
      const out = workoutsToSave(read, idsFor(names, matched, saved), taken)
      const count = await store.importWorkouts(out.workouts)
      setDone(
        [
          `We brought in ${plural(count, 'workout')}.`,
          out.skippedDays ? `${plural(out.skippedDays, 'day')} had a workout already, so we left ${out.skippedDays === 1 ? 'it' : 'them'} out.` : '',
          out.skippedSets ? `We left out ${plural(out.skippedSets, 'set')} that looked wrong.` : '',
        ]
          .filter(Boolean)
          .join(' '),
      )
      setText(null)
    } catch {
      setError('Couldn’t bring them in. Check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="sheet import-workouts" aria-label="Bring in workouts">
      <header className="sheet-head">
        <h2>Bring in workouts</h2>
        <button className="link" onClick={onClose}>Close</button>
      </header>
      <p className="muted">Bring your old workouts from Strong, Hevy or FitNotes.</p>
      <ol className="steps">
        <li>In the other app, export your workouts as a CSV file.</li>
        <li>Pick that file here.</li>
      </ol>
      <label className="field">
        <span>Workout file</span>
        <input type="file" accept=".csv,text/csv,text/plain" aria-label="Workout file" disabled={busy} onChange={(e) => void pick(e.currentTarget)} />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      {done && <p className="info" role="status">{done}</p>}

      {read && (
        <section aria-label="What we found">
          <h3>From {APP_NAMES[read.app]}</h3>
          {read.app === 'strong' && (
            <fieldset className="choice">
              <legend>Weights in Strong were in</legend>
              <label><input type="radio" name="unit" checked={unit === 'kg'} onChange={() => setUnit('kg')} /> kg</label>
              <label><input type="radio" name="unit" checked={unit === 'lb'} onChange={() => setUnit('lb')} /> lb</label>
            </fieldset>
          )}
          {!read.workouts.length && <p className="muted">We found no workouts in this file.</p>}
          {first && last && (
            <p>
              {plural(read.workouts.length, 'workout')} from {shortDate(first)} to {shortDate(last)}.
            </p>
          )}
          {first && !plan && !error && <p className="muted">Checking your workouts…</p>}
          {plan && (
            <ul className="reasons" aria-label="Summary">
              <li>{plural(plan.workouts.length, 'workout')} to bring in, with {plural(plan.workouts.reduce((n, w) => n + w.sets.length, 0), 'set')}.</li>
              {plan.skippedDays > 0 && <li>{plural(plan.skippedDays, 'day')} {plan.skippedDays === 1 ? 'has' : 'have'} a workout here already. We will leave {plan.skippedDays === 1 ? 'it' : 'them'} out.</li>}
              {plan.skippedSets > 0 && <li>{plural(plan.skippedSets, 'set')} look wrong, so we will leave them out.</li>}
            </ul>
          )}
          {fresh.length > 0 && (
            <>
              <h4>New exercises</h4>
              <p className="muted">We don’t have these yet. They become your own exercises. Check the main muscle.</p>
              <ul className="session-list" aria-label="New exercises">
                {fresh.map((e) => (
                  <li key={e.name}>
                    <label className="field">
                      <span>{e.name}</span>
                      <select aria-label={`Muscle for ${e.name}`} value={muscles.get(e.name) ?? e.primary} onChange={(ev) => setMuscles(new Map(muscles).set(e.name, ev.target.value as Muscle))}>
                        {MUSCLES.map((m) => (
                          <option key={m} value={m}>{MUSCLE_NAMES[m]}</option>
                        ))}
                      </select>
                    </label>
                  </li>
                ))}
              </ul>
            </>
          )}
          {!store.importWorkouts && <p className="muted">Bringing in workouts needs a connection.</p>}
          <button className="primary" disabled={busy || !plan?.workouts.length || !store.importWorkouts} onClick={() => void bringIn()}>
            {busy ? 'Bringing them in…' : 'Bring them in'}
          </button>
        </section>
      )}
    </section>
  )
}
