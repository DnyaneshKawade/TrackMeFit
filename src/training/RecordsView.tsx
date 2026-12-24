// Records and progress (spec T-044): a workout calendar, the exercises done
// in the last year, each exercise's records, history and graph (T-106), and
// a plate calculator with Indian gym plates.

import { EmptyArt } from '../ui/EmptyArt'
import { useEffect, useMemo, useState } from 'react'
import { describePlates, gymFor, platesFor } from '../engine/plates'
import { useWeightUnit } from '../settings/units'
import { shiftDate } from '../log/types'
import { DOT_GROUPS, dayGroups, monthGrid, monthOf, monthRange, shiftMonth } from './calendar'
import { cardioById } from './cardio'
import { CardioDetail } from './CardioLog'
import { exerciseById } from './exercises'
import { ExerciseDetail } from './ExerciseDetail'
import { ShareWorkout } from './ShareWorkout'
import { TrainingVolume } from './TrainingVolume'
import type { Session, SessionSummary, WorkoutStore } from './types'
import { Skeleton } from '../ui/Skeleton'

const shortDate = (iso: string) => new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
const longDate = (iso: string) => new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })
const monthName = (month: string) => new Date(month + '-01T00:00:00').toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
const nameOf = (id: string) => exerciseById.get(id)?.name ?? cardioById.get(id)?.name ?? 'Exercise no longer in your list'
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`
// The main muscle of an exercise, or cardio, for the calendar dots (T-120).
const kindOf = (id: string) => (cardioById.has(id) ? 'cardio' : exerciseById.get(id)?.primary ?? null)
const GROUP_NAME = new Map(DOT_GROUPS)

function Calendar({ store, today, onOpen, onLogOn }: { store: WorkoutStore; today: string; onOpen?: (s: Session) => void; onLogOn?: (date: string) => void }) {
  const [month, setMonth] = useState(monthOf(today))
  const [list, setList] = useState<SessionSummary[] | null>(null)
  const [error, setError] = useState(false)
  const [picked, setPicked] = useState<string | null>(null)
  // Show only the days with this exercise (T-120).
  const [only, setOnly] = useState<string | null>(null)

  useEffect(() => {
    let live = true
    setList(null)
    setError(false)
    setPicked(null)
    const [from, to] = monthRange(month)
    store.summaries(from, to).then(
      (l) => live && setList(l.filter((s) => !s.skipped)),
      () => live && setError(true),
    )
    return () => {
      live = false
    }
  }, [store, month])

  // The exercises done this month, for the filter; the picked one stays listed.
  const choices = useMemo(() => {
    const ids = new Set<string>()
    for (const s of list ?? []) for (const id of s.exerciseIds) ids.add(id)
    if (only) ids.add(only)
    return [...ids].map((id) => [id, nameOf(id)] as const).sort((a, b) => a[1].localeCompare(b[1]))
  }, [list, only])
  const shown = useMemo(() => (only ? (list ?? []).filter((s) => s.exerciseIds.includes(only)) : (list ?? [])), [list, only])
  // One pass to group the month's workouts by day.
  const byDay = useMemo(() => {
    const m = new Map<string, SessionSummary[]>()
    for (const s of shown) m.set(s.performedOn, [...(m.get(s.performedOn) ?? []), s])
    return m
  }, [shown])
  const groups = useMemo(() => dayGroups(shown, kindOf), [shown])
  const used = useMemo(() => DOT_GROUPS.filter(([g]) => [...groups.values()].some((x) => x.includes(g))), [groups])

  return (
    <section aria-label="Workout calendar" className="calendar">
      <header className="sheet-head">
        <button className="link" aria-label="Month before" onClick={() => setMonth(shiftMonth(month, -1))}>‹</button>
        <h3>{monthName(month)}</h3>
        <button className="link" aria-label="Month after" disabled={month >= monthOf(today)} onClick={() => setMonth(shiftMonth(month, 1))}>›</button>
      </header>
      {error && <p className="error">Couldn’t load your workouts. Check your connection.</p>}
      {list && (
        <p className="muted">
          {plural(shown.length, 'workout', 'workouts')}
          {only ? ` with ${nameOf(only)}` : ''} in {monthName(month)}.
        </p>
      )}
      {choices.length > 0 && (
        <label className="graph-kind">
          Show days with
          <select
            value={only ?? ''}
            onChange={(e) => {
              setOnly(e.target.value || null)
              setPicked(null)
            }}
          >
            <option value="">All exercises</option>
            {choices.map(([id, name]) => (
              <option key={id} value={id}>{name}</option>
            ))}
          </select>
        </label>
      )}
      <table className="month">
        <thead>
          <tr>
            {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
              <th key={i} scope="col">{d}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {monthGrid(month).map((week, i) => (
            <tr key={i}>
              {week.map((date, j) => {
                if (!date) return <td key={j} />
                const done = byDay.get(date)
                const day = Number(date.slice(8))
                const dots = groups.get(date) ?? []
                return (
                  <td key={j}>
                    {done ? (
                      <button
                        className={date === picked ? 'day trained on' : 'day trained'}
                        aria-label={`${longDate(date)}: ${plural(done.length, 'workout', 'workouts')}${dots.length ? `. ${dots.map((g) => GROUP_NAME.get(g)).join(', ')}` : ''}`}
                        aria-pressed={date === picked}
                        onClick={() => setPicked(date === picked ? null : date)}
                      >
                        {day}
                      </button>
                    ) : onLogOn && date <= today && date >= shiftDate(today, -365) ? (
                      // Any past day opens, as in FitNotes: log a workout there (T-199).
                      <button
                        className={`day${date === today ? ' today' : ''}${date === picked ? ' on' : ''}`}
                        aria-label={`${longDate(date)}: no workout`}
                        aria-pressed={date === picked}
                        onClick={() => setPicked(date === picked ? null : date)}
                      >
                        {day}
                      </button>
                    ) : (
                      <span className={date === today ? 'day today' : 'day'}>{day}</span>
                    )}
                    {dots.length > 0 && (
                      <span className="dots" aria-hidden="true">
                        {dots.map((g) => (
                          <i key={g} className={`dot g-${g}`} />
                        ))}
                      </span>
                    )}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {used.length > 0 && (
        <ul className="dot-key" aria-label="What the dots mean">
          {used.map(([g, name]) => (
            <li key={g}>
              <i className={`dot g-${g}`} aria-hidden="true" /> {name}
            </li>
          ))}
        </ul>
      )}
      {picked && (
        <ul className="session-list" aria-label={`Workouts on ${longDate(picked)}`}>
          {(byDay.get(picked) ?? []).map((s) => (
            <li key={s.id}>
              <strong>{s.name}</strong> <span className="muted">· {plural(s.exerciseIds.length, 'exercise', 'exercises')}</span>
              {onOpen && <OpenWorkout store={store} date={picked} id={s.id} name={`${s.name} on ${longDate(picked)}`} onOpen={onOpen} />}
              <ShareWorkout
                label="Share"
                ariaLabel={`Share ${s.name} on ${longDate(picked)}`}
                load={async () => (await store.sessionsOn(picked)).find((x) => x.id === s.id)}
              />
            </li>
          ))}
        </ul>
      )}
      {picked && !byDay.get(picked) && <p className="muted">No workout on {longDate(picked)}.</p>}
      {picked && onLogOn && (
        <button className="secondary" onClick={() => onLogOn(picked)}>
          {byDay.get(picked) ? 'Log another workout on this day' : 'Log a workout on this day'}
        </button>
      )}
    </section>
  )
}

/** Opens a past workout to add, change or delete sets (T-128). It reads the day only when tapped. */
function OpenWorkout({ store, date, id, name, onOpen }: { store: WorkoutStore; date: string; id: string; name: string; onOpen: (s: Session) => void }) {
  const [error, setError] = useState(false)
  const open = async () => {
    setError(false)
    try {
      const s = (await store.sessionsOn(date)).find((x) => x.id === id)
      if (!s) throw new Error('missing')
      onOpen(s)
    } catch {
      setError(true)
    }
  }
  return (
    <>
      <button className="secondary" aria-label={`Open ${name}`} onClick={() => void open()}>Go to workout</button>
      {error && <small className="error" role="alert">Couldn’t open it. Check your connection.</small>}
    </>
  )
}

type ExerciseSort = 'latest' | 'oldest' | 'most' | 'name'
const EXERCISE_SORTS: [ExerciseSort, string][] = [
  ['latest', 'Last done, newest first'],
  ['oldest', 'Last done, oldest first'],
  ['most', 'Done most'],
  ['name', 'Name, A to Z'],
]
type ExerciseRow = { id: string; lastOn: string; times: number }

/** Your exercises in the order picked (T-199). Ties keep the newest first. */
function sortExercises(list: ExerciseRow[], sort: ExerciseSort): ExerciseRow[] {
  const byDate = [...list].sort((a, b) => b.lastOn.localeCompare(a.lastOn))
  if (sort === 'oldest') return byDate.reverse()
  if (sort === 'most') return byDate.sort((a, b) => b.times - a.times)
  if (sort === 'name') return byDate.sort((a, b) => nameOf(a.id).localeCompare(nameOf(b.id)))
  return byDate
}

function ExerciseList({ store, today, onPick }: { store: WorkoutStore; today: string; onPick: (id: string) => void }) {
  const [list, setList] = useState<ExerciseRow[] | null>(null)
  const [error, setError] = useState(false)
  const [sort, setSort] = useState<ExerciseSort>('latest')
  const sorted = useMemo(() => (list ? sortExercises(list, sort) : null), [list, sort])
  useEffect(() => {
    let live = true
    store.summaries(shiftDate(today, -365), today).then(
      (sessions) => {
        // Newest first, so the first time an exercise is seen is its latest.
        const seen = new Map<string, ExerciseRow>()
        for (const s of sessions)
          for (const id of s.exerciseIds) {
            const e = seen.get(id)
            if (e) e.times++
            else seen.set(id, { id, lastOn: s.performedOn, times: 1 })
          }
        if (live) setList([...seen.values()])
      },
      () => live && setError(true),
    )
    return () => {
      live = false
    }
  }, [store, today])

  return (
    <section aria-label="Your exercises">
      <h3>Your exercises</h3>
      {error && <p className="error">Couldn’t load your exercises. Check your connection.</p>}
      {!error && !list && <Skeleton cards={1} lines={1} />}
      {list?.length === 0 && (
        <div className="empty">
          <EmptyArt kind="workout" />
          <p className="muted">Your records start with your first workout.</p>
        </div>
      )}
      {list && list.length > 1 && (
        <label className="graph-kind">
          Sort by
          <select value={sort} onChange={(e) => setSort(e.target.value as ExerciseSort)}>
            {EXERCISE_SORTS.map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
        </label>
      )}
      <ul className="session-list" aria-label="Exercises done">
        {sorted?.map((e) => (
          <li key={e.id}>
            <button className="day-button" onClick={() => onPick(e.id)}>
              <strong>{nameOf(e.id)}</strong>
              <span className="muted">
                Last done {shortDate(e.lastOn)} · {plural(e.times, 'workout', 'workouts')}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function PlateCalculator({ initial = '' }: { initial?: string }) {
  const unit = useWeightUnit()
  const gym = gymFor(unit)
  const [weight, setWeight] = useState(initial)
  const [picked, setBar] = useState<number | null>(null)
  const bar = picked !== null && gym.bars.includes(picked) ? picked : gym.bars[0]
  const w = Number(weight.replace(',', '.'))
  const load = weight.trim() ? platesFor(w, bar, gym.plates, unit) : null
  return (
    <section aria-label="Plate calculator" className="plates">
      <h3>Plate calculator</h3>
      <div className="plate-row">
 <input aria-label={`Weight to lift (${unit})`} placeholder={unit} inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} />
        <span className="range" role="group" aria-label="Bar weight">
          {gym.bars.map((b) => (
            <button key={b} className="chip" aria-pressed={b === bar} onClick={() => setBar(b)}>
              {b} {unit} bar
            </button>
          ))}
        </span>
      </div>
      {load && (
        <p role="status">
          {load.perSide.length > 0 && (
            <>
              Each side: <strong>{describePlates(load.perSide, unit)}</strong>.{' '}
            </>
          )}
          {load.reason && <span className="muted">{load.reason}</span>}
        </p>
      )}
      <p className="muted">
        Uses {gym.plates.slice(0, -1).join(', ')} and {gym.plates[gym.plates.length - 1]} {unit} plates.
      </p>
    </section>
  )
}

export function RecordsView({ store, today, onClose, onOpen, onLogOn }: { store: WorkoutStore; today: string; onClose: () => void; onOpen?: (s: Session) => void; onLogOn?: (date: string) => void }) {
  const [exerciseId, setExerciseId] = useState<string | null>(null)
  return (
    <section className="sheet records-view" aria-label="Records and progress">
      <header className="sheet-head">
        <h2>Records and progress</h2>
        <button className="link" onClick={onClose}>Close</button>
      </header>
      {exerciseId ? (
        cardioById.has(exerciseId) ? (
          <CardioDetail store={store} exerciseId={exerciseId} onBack={() => setExerciseId(null)} />
        ) : (
          <ExerciseDetail store={store} exerciseId={exerciseId} today={today} onBack={() => setExerciseId(null)} onOpen={onOpen} />
        )
      ) : (
        <>
          <Calendar store={store} today={today} onOpen={onOpen} onLogOn={onLogOn} />
          <TrainingVolume store={store} today={today} onOpen={onOpen} />
          <ExerciseList store={store} today={today} onPick={setExerciseId} />
          <PlateCalculator />
        </>
      )}
    </section>
  )
}
