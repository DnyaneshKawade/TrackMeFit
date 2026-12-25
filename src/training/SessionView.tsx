import { useEffect, useRef, useState } from 'react'
import { useFullScreen } from '../ui/fullScreen'
import { describePlates, gymFor, platesFor } from '../engine/plates'
import { shownWeight, stepIn, toKg, weightText, type WeightUnit } from '../engine/units'
import { useWeightUnit } from '../settings/units'
import { myoText, newRecord, type StrengthSession } from '../engine/strength'
import { assistedNewRecord } from '../engine/assisted'
import { PLATEAU_SESSIONS, plateauCheck } from '../engine/plateau'
import { suggestNext } from './suggestNext'
import { daysSinceTrained } from '../engine/lastTrained'
import { shiftDate } from '../log/types'
import { FEELS, feelNote, setsToday, toFeel, type Feel } from '../engine/readiness'
import { LANDMARKS, lightWeek, targetRir, type LightLoad, type Muscle, type Recovery } from '../engine/training'
import { warmupSets } from '../engine/warmup'
import { exerciseById, MUSCLE_NAMES, similarExercise, techniqueSearchUrl, type Exercise, type ExerciseSetting } from './exercises'
import { ExercisePicker, type ExerciseLibrary } from './ExercisePicker'
import { ExerciseDetail } from './ExerciseDetail'
import { SyncNote } from '../sync/SyncNote'
import { useSync } from '../sync/useSync'
import { CopyWorkout, type Copied } from './CopyWorkout'
import { cardioById } from './cardio'
import { CardioDetail, CardioLog, CardioPicker } from './CardioLog'
import { ExerciseSettings } from './ExerciseSettings'
import { WorkoutClock } from './WorkoutClock'
import { isFinished, markEnd, readEnd } from './workoutClock'
import { readFeel, readHidden, readOrder, readShort, saveFeel, saveHidden, saveOrder, saveShort } from './hiddenExercises'
import { shortDay } from '../engine/shortWorkout'
import { inOrder, moveItem } from '../engine/reorder'
import { DragHandle } from '../ui/DragHandle'
import { readLightLoad, saveLightLoad } from './lightLoad'
import { ShareWorkout } from './ShareWorkout'
import { NextTimeView } from './ReviewView'
import { EFFORT, FeedbackSheet, PUMP, type QuickAnswer } from './FeedbackSheet'
import { FinishView } from './FinishView'
import { repOutCheck, repOutDue } from '../engine/repOut'
import { buzzForWin } from '../settings/motion'
import { deloadAdvice, isDeloadWeek, weekLabel } from './progression'
import { PairWarning } from './PairWarning'
import { formatRest, REST_STEP, restAfterSet, restLeft, supersetGroups } from './restTimer'
import {
  checkSet,
  describeSets,
  MAX_SET_NOTE,
  parseMiniReps,
  MAX_WORKOUT_NOTE,
  SET_TAGS,
  workingSets,
  type PastSession,
  type Plan,
  type PlanExercise,
  type NewSet,
  type Session,
  type SetLog,
  type SetTag,
  type WorkoutStore,
} from './types'

/** Counts down the rest after a set; the end time comes from the clock. */
function RestTimer({ endsAt, onChange }: { endsAt: number; onChange: (endsAt: number | null) => void }) {
  const [now, setNow] = useState(() => Date.now())
  const left = restLeft(endsAt, now)
  useEffect(() => {
    if (left === 0) {
      try {
        navigator.vibrate?.([200, 100, 200])
      } catch {
        // No vibration on this phone.
      }
      return
    }
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [left === 0]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="rest-timer" role="timer" aria-label="Rest">
      <strong>{left === 0 ? 'Rest over' : `Rest ${formatRest(left)}`}</strong>
      {left > 0 && (
        <>
          <button className="step" aria-label="15 seconds less rest" onClick={() => onChange(endsAt - REST_STEP * 1000)}>−15 s</button>
          <button className="step" aria-label="15 seconds more rest" onClick={() => onChange(endsAt + REST_STEP * 1000)}>+15 s</button>
        </>
      )}
      <button className="link" onClick={() => onChange(null)}>{left === 0 ? 'OK' : 'Skip'}</button>
    </div>
  )
}

function WorkoutNote({ store, session }: { store: WorkoutStore; session: Session }) {
  const [note, setNote] = useState(session.note ?? '')
  const [saved, setSaved] = useState(session.note ?? '')
  const [error, setError] = useState<string | null>(null)
  const save = async () => {
    if (note.trim() === saved.trim()) return
    try {
      await store.saveNote(session.id, note)
      setSaved(note)
      setError(null)
    } catch {
      setError('Couldn’t save the notes. Try again.')
    }
  }
  return (
    <label className="workout-note">
      <span>Workout notes</span>
      <textarea aria-label="Workout notes" maxLength={MAX_WORKOUT_NOTE} rows={2} value={note} onChange={(e) => setNote(e.target.value)} onBlur={() => void save()} />
      {error && <small className="error" role="alert">{error}</small>}
    </label>
  )
}

/** Deletes the whole workout after a second tap (T-123). */
function DeleteWorkout({ store, session, onDeleted }: { store: WorkoutStore; session: Session; onDeleted: () => void }) {
  const [asking, setAsking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const n = session.sets.length
  const remove = async () => {
    setBusy(true)
    setError(false)
    try {
      await store.deleteSession(session.id)
      onDeleted()
    } catch {
      setError(true)
      setBusy(false)
    }
  }
  if (!asking) return <button className="link danger delete-workout" onClick={() => setAsking(true)}>Delete this workout</button>
  return (
    <div className="delete-workout" role="group" aria-label="Delete this workout?">
      <p>{n ? `Delete this workout and its ${n} ${n === 1 ? 'set' : 'sets'}?` : 'Delete this workout?'} You can’t undo this.</p>
      <button className="link danger" disabled={busy} onClick={() => void remove()}>Yes, delete</button>
      <button className="link" onClick={() => setAsking(false)}>Keep it</button>
      {error && <p className="error" role="alert">Couldn’t delete it. Check your connection and try again.</p>}
    </div>
  )
}

/** A plan's training block; beginners keep the simpler light week (T-082n). */
export interface Block {
  week: number
  hardWeeks: number
  beginner?: boolean
  /** Local date the block started, for once-a-block checks (T-082k). */
  startedOn?: string
  /** 60 or over: big lifts keep 2 reps left and rest longer (T-082l). */
  older?: boolean
}

export function SessionView({
  store,
  session: initial,
  planned,
  block,
  weekly,
  library,
  past = false,
  next,
  nextTime,
  onSkipLight,
  onClose,
}: {
  store: WorkoutStore
  session: Session
  planned: PlanExercise[]
  /** Each muscle's sets a week in the plan (T-082e). */
  weekly?: Partial<Record<Muscle, number>>
  /** The plan's training block, when the session follows a plan day. */
  block?: Block
  library?: ExerciseLibrary
  /** Logged for an earlier day, so no live clocks (T-126). */
  past?: boolean
  /** The plan's next workout, for the finish screen (T-155). */
  next?: string
  /** The plan this workout follows, for set changes right after it (T-177). */
  nextTime?: { plan: Plan; beginner?: boolean }
  /** Skips the light week and starts the next block today (T-197). */
  onSkipLight?: () => Promise<void>
  onClose: () => void
}) {
  const [session, setSession] = useState(initial)
  // Exercises done as a superset with the next one; starts from the plan.
  const [linked, setLinked] = useState(() => new Set(planned.filter((p) => p.supersetNext).map((p) => p.exerciseId)))
  // In a superset, the exercise to do next after a set is logged.
  const [now, setNow] = useState<string | null>(null)
  const [extra, setExtra] = useState<string[]>([])
  // Exercises taken out of this workout only; the plan keeps them (T-130).
  const [hidden, setHidden] = useState(() => new Set(readHidden(initial.id)))
  const [lastHidden, setLastHidden] = useState<string | null>(null)
  // The order exercises were dragged into, for this workout only (T-171).
  const [order, setOrder] = useState(() => readOrder(initial.id))
  const orderRef = useRef(order)
  useEffect(() => {
    orderRef.current = order
  }, [order])
  const hide = (id: string, on: boolean) => {
    const next = new Set(hidden)
    if (on) next.add(id)
    else next.delete(id)
    setHidden(next)
    setLastHidden(on ? id : null)
    saveHidden(session.id, [...next])
  }
  // How hard and pump, asked at each muscle's last planned set (T-175).
  const [quick, setQuick] = useState<Partial<Record<Muscle, QuickAnswer>>>({})
  const answerQuick = (m: Muscle, patch: QuickAnswer) => setQuick((q) => ({ ...q, [m]: { ...q[m], ...patch } }))
  // "How do you feel today?" before the first set, kept on the phone (T-082m).
  const [feel, setFeel] = useState(() => toFeel(readFeel(initial.id)))
  const answerFeel = (f: Feel | null) => {
    setFeel(f)
    saveFeel(session.id, f)
  }
  // "Only 30 minutes today", kept on the phone (T-231).
  const [short, setShort] = useState(() => readShort(initial.id))
  const answerShort = (on: boolean) => {
    setShort(on)
    saveShort(session.id, on)
  }
  const [lightLoad, setLightLoad] = useState(readLightLoad)
  const pickLight = (l: LightLoad) => {
    setLightLoad(l)
    saveLightLoad(l)
  }
  const [picking, setPicking] = useState(false)
  // Days since each muscle was trained, read when the picker opens (T-176).
  const [lastTrained, setLastTrained] = useState<{ days: Map<Muscle, number>; period: number } | null>(null)
  useEffect(() => {
    if (!picking || past) return
    let live = true
    const day = session.performedOn
    store.summaries(shiftDate(day, -LAST_TRAINED_DAYS), day).then(
      (list) => live && setLastTrained({ days: daysSinceTrained(list, (id) => exerciseById.get(id)?.primary, day), period: LAST_TRAINED_DAYS }),
      () => {},
    )
    return () => {
      live = false
    }
  }, [picking, past, store, session.performedOn])
  const [askFeedback, setAskFeedback] = useState(false)
  const [reviewing, setReviewing] = useState(false)
  // The finish screen comes before the feedback questions (T-155).
  const [finishing, setFinishing] = useState(false)
  // Done was tapped before: the clock stays still and Done becomes Close (T-196).
  const [ended, setEnded] = useState(() => readEnd(initial.id))
  // "How did it heal?" answers given in this workout, per muscle (T-082g).
  const [healed, setHealed] = useState<Map<Muscle, Recovery>>(new Map())
  const answerHealed = async (muscle: Muscle, r: Recovery) => {
    setHealed((h) => new Map(h).set(muscle, r))
    try {
      await store.saveFeedback(session.id, [{ muscle, recovery: r, pain: false }])
    } catch {
      // A missed answer only means sets stay the same next week.
    }
  }
  const [restEnds, setRestEnds] = useState<number | null>(null)
  // An exercise's history and graph, opened from its card (T-106).
  const [detail, setDetail] = useState<string | null>(null)
  // Sets from a past workout that fill today's boxes (T-113).
  const [copying, setCopying] = useState(false)
  const [copied, setCopied] = useState<Map<string, Copied>>(new Map())
  // Cardio is picked from its own short list (T-114).
  const [addingCardio, setAddingCardio] = useState(false)
  // Bumped when an exercise's settings change, so cards read them again (T-112).
  const [, setSettingsSaved] = useState(0)
  const saveSetting =
    library?.saveSetting &&
    (async (s: ExerciseSetting) => {
      await library.saveSetting!(s)
      setSettingsSaved((n) => n + 1)
    })

  const trained = [...new Set(session.sets.map((s) => exerciseById.get(s.exerciseId)?.primary).filter((m) => m !== undefined))]

  // Set changes for the muscles just trained, once the answers are saved (T-177).
  // The running workout fills the screen; the finish and review screens do not (T-284).
  useFullScreen(!finishing && !askFeedback && !(reviewing && nextTime))
  if (reviewing && nextTime) {
    return <NextTimeView store={store} plan={nextTime.plan} today={session.performedOn} trained={trained} beginner={nextTime.beginner} sessionId={session.id} onDone={onClose} />
  }

  if (askFeedback) {
    return (
      <FeedbackSheet
        muscles={trained}
        exercises={[...new Set(session.sets.map((s) => s.exerciseId))]}
        initial={quick}
        onSkip={async () => {
          // Answers given at the last set are kept even when the sheet is skipped.
          const given = trained.flatMap((m) => (quick[m]?.effort ? [{ muscle: m, ...quick[m], pain: false }] : []))
          try {
            if (given.length) {
              await store.saveFeedback(session.id, given)
              if (nextTime) return setReviewing(true)
            }
          } catch {
            // A missed answer only means sets stay the same next week.
          }
          onClose()
        }}
        onSave={async (f) => {
          await store.saveFeedback(session.id, f)
          if (nextTime && f.length) setReviewing(true)
          else onClose()
        }}
      />
    )
  }

  if (finishing) return <FinishView store={store} session={session} next={next} onNext={() => setAskFeedback(true)} />

  const logged = new Set(session.sets.map((s) => s.exerciseId))
  // A removed exercise comes back if it has sets, so no logged set is ever hidden.
  // Short: the main exercises at 2 sets each; the rest wait (T-231). Not in a light week.
  const lightWeekNow = !!block && isDeloadWeek(block.week, block.hardWeeks)
  const shortPlan = short && !lightWeekNow && planned.length > 0 ? shortDay(planned) : null
  const dropped = new Set(shortPlan?.dropped ?? [])
  const all = [...new Set([...planned.map((p) => p.exerciseId), ...logged, ...extra])].filter((id) => (!hidden.has(id) && !dropped.has(id)) || logged.has(id))
  // Cardio has its own cards after the strength exercises and is never in a superset.
  const strength = all.filter((id) => !cardioById.has(id))
  const ids = inOrder(strength, order)
  // Each muscle's first exercise today, where its soreness is asked (T-082g).
  const firstOf = new Map<Muscle, string>()
  for (const id of ids) {
    const m = exerciseById.get(id)?.primary
    if (m && !firstOf.has(m)) firstOf.set(m, id)
  }
  // Tired: one set less on each exercise today, not in the light week (T-082m).
  const planFor = (id: string) => {
    const p = planned.find((x) => x.exerciseId === id)
    if (!p) return p
    const sets = shortPlan?.kept.get(id) ?? p.sets
    return feel && !lightWeekNow ? { ...p, sets: setsToday(sets, feel) } : { ...p, sets }
  }
  // A muscle is done when all its planned exercises today have their sets.
  // Its last one asks how hard it was, while it is fresh (T-175).
  const workingDone = (id: string) => session.sets.filter((x) => x.exerciseId === id && x.tag !== 'warmup' && x.tag !== 'drop').length
  const lastOf = new Map<Muscle, string>()
  for (const id of ids) {
    const m = exerciseById.get(id)?.primary
    if (m && planned.some((p) => p.exerciseId === id)) lastOf.set(m, id)
  }
  const muscleDone = (m: Muscle) => ids.every((id) => exerciseById.get(id)?.primary !== m || !planned.some((p) => p.exerciseId === id) || workingDone(id) >= (planFor(id)?.sets ?? 1))
  // The first exercise with planned sets still to do starts open.
  const firstOpen =
    ids.find((id) => {
      const done = session.sets.filter((s) => s.exerciseId === id).length
      return done < (planFor(id)?.sets ?? 1)
    }) ?? ids[0]
  // A moved exercise leaves its supersets, so no pair changes by surprise.
  // The ref keeps each step of one drag working from the step before.
  const moveExercise = (from: number, to: number) => {
    const now = inOrder(strength, orderRef.current)
    const next = moveItem(now, from, to)
    setLinked((l) => {
      const copy = new Set(l)
      for (const id of [now[from], now[from - 1], now[to < from ? to - 1 : to]]) if (id) copy.delete(id)
      return copy
    })
    orderRef.current = next
    setOrder(next)
    saveOrder(session.id, next)
  }
  const cardioIds = all.filter((id) => cardioById.has(id))

  if (picking) {
    return (
      <ExercisePicker
        library={library}
        lastTrained={lastTrained ?? undefined}
        onClose={() => setPicking(false)}
        onPick={(e) => {
          setExtra((x) => [...x, e.id])
          if (hidden.has(e.id)) hide(e.id, false)
          setPicking(false)
        }}
      />
    )
  }

  // An empty workout closed with no sets and no note is dropped, so it never
  // counts as a workout (T-186). A plan day is kept: its order and removed
  // exercises stay for when the person comes back.
  const leaveEmpty = async () => {
    if (!session.sets.length && !session.planDayId && !session.skipped) {
      try {
        const now = (await store.sessionsOn(session.performedOn)).find((x) => x.id === session.id)
        if (now && !now.sets.length && !now.note?.trim()) await store.deleteSession(session.id)
      } catch {
        // Kept: the person can still delete it from the workout list.
      }
    }
    onClose()
  }
  const finished = !past && isFinished(ended, session.sets.length)
  const finish = () => {
    setEnded(markEnd(session.id, Date.now(), session.sets.length))
    setFinishing(true)
  }
  return (
    <>
      {detail && (
        <section className="sheet records-view">
          {cardioById.has(detail) ? (
            <CardioDetail store={store} exerciseId={detail} backLabel="← Back to workout" onBack={() => setDetail(null)} />
          ) : (
            <ExerciseDetail store={store} exerciseId={detail} today={session.performedOn} backLabel="← Back to workout" onBack={() => setDetail(null)} />
          )}
        </section>
      )}
      {/* Hidden, not closed, so typed weights and the rest timer stay. */}
      <section className="session" aria-label={session.name} hidden={!!detail} data-reorder>
        <header className="sheet-head">
          <h2>{session.name}</h2>
          {finished ? (
            <button className="link" onClick={onClose}>Close</button>
          ) : (
            <button className="link" onClick={() => (trained.length && !past ? finish() : void leaveEmpty())}>Done</button>
          )}
        </header>
        {/* The clock tile comes first, like template page 12. */}
        {past ? (
          <p className="muted">Past workout on {new Date(session.performedOn + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}.</p>
        ) : (
          <WorkoutClock sessionId={session.id} setCount={session.sets.length} startedEmpty={initial.sets.length === 0} endedAt={finished ? ended.at : null} />
        )}
        {block && <p className="muted">{weekLabel(block.week, block.hardWeeks)}</p>}
        {block && isDeloadWeek(block.week, block.hardWeeks) && onSkipLight && (
          <p className="muted">
            Feel fresh? Skip it and start week 1 today.{' '}
            <button className="link" onClick={() => void onSkipLight()}>
              Skip the light week
            </button>
          </p>
        )}
        {block && isDeloadWeek(block.week, block.hardWeeks) && !block.beginner && (
          <div className="choice" role="group" aria-label="Light week weights">
            {LIGHT_LOADS.map(([l, label]) => (
              <button key={l} className="chip" aria-pressed={lightLoad === l} onClick={() => pickLight(l)}>
                {label}
              </button>
            ))}
          </div>
        )}
        {!past && !lightWeekNow && planned.length > 0 && (feel ? (
          <p className="muted feel-note" role="status">
            ✓ {feelNote(feel)} <button className="link" onClick={() => answerFeel(null)}>Change</button>
          </p>
        ) : session.sets.length === 0 && (
          <div className="choice" role="group" aria-label="How do you feel today?">
            <span className="muted">How do you feel today?</span>
            {FEELS.map(([f, label]) => (
              <button key={f} className="chip" onClick={() => answerFeel(f)}>
                {label}
              </button>
            ))}
          </div>
        ))}
        {!past && !lightWeekNow && planned.length > 1 && (shortPlan ? (
          <p className="muted feel-note" role="status">
            ✓ {shortPlan.note} <button className="link" onClick={() => answerShort(false)}>Full workout</button>
          </p>
        ) : (
          <button className="chip short-chip" onClick={() => answerShort(true)}>
            Only 30 minutes today
          </button>
        ))}
        {!past && restEnds !== null && <RestTimer key={restEnds} endsAt={restEnds} onChange={setRestEnds} />}
        <SyncNote sync={store.sync} noun={['workout entry', 'workout entries']} />
        {lastHidden && hidden.has(lastHidden) && (
          <p className="undo-row" role="status">
            {exerciseById.get(lastHidden)?.name ?? 'Exercise'} removed from this workout.{' '}
            <button className="link" onClick={() => hide(lastHidden, false)}>Undo</button>
          </p>
        )}
        {supersetGroups(ids, linked).map((group) => {
          const exercises = group.flatMap((id) => exerciseById.get(id) ?? [])
          const cards = exercises.map((exercise, i) => {
            const next = ids[ids.indexOf(exercise.id) + 1]
            return (
              <ExerciseLog
                key={exercise.id}
                store={store}
                session={session}
                exercise={exercise}
                plan={planFor(exercise.id)}
                block={block}
                lightLoad={lightLoad}
                warm={ids.slice(0, ids.indexOf(exercise.id)).some((id) => exerciseById.get(id)?.primary === exercise.primary)}
                firstIsolation={ids.find((id) => { const e = exerciseById.get(id); return e?.primary === exercise.primary && e.isolation }) === exercise.id}
                weekly={weekly?.[exercise.primary]}
                askHealed={
                  // At the muscle's first exercise, before any of its sets (T-082g).
                  !past && !healed.has(exercise.primary) && firstOf.get(exercise.primary) === exercise.id &&
                  !session.sets.some((x) => exerciseById.get(x.exerciseId)?.primary === exercise.primary)
                    ? (r) => void answerHealed(exercise.primary, r)
                    : undefined
                }
                healed={firstOf.get(exercise.primary) === exercise.id ? healed.get(exercise.primary) : undefined}
                others={ids}
                current={now === exercise.id}
                startOpen={exercise.id === firstOpen || extra.includes(exercise.id)}
                superset={
                  next
                    ? {
                        on: linked.has(exercise.id),
                        toggle: () =>
                          setLinked((l) => {
                            const copy = new Set(l)
                            if (copy.has(exercise.id)) copy.delete(exercise.id)
                            else copy.add(exercise.id)
                            return copy
                          }),
                      }
                    : undefined
                }
                quick={
                  !past && lastOf.get(exercise.primary) === exercise.id && muscleDone(exercise.primary)
                    ? { answer: quick[exercise.primary] ?? {}, onAnswer: (a) => answerQuick(exercise.primary, a) }
                    : undefined
                }
                onChange={setSession}
                onDetail={() => setDetail(exercise.id)}
                onRemove={logged.has(exercise.id) ? undefined : () => hide(exercise.id, true)}
                move={{ index: ids.indexOf(exercise.id), count: ids.length, onMove: moveExercise }}
                saveSetting={saveSetting}
                copied={copied.get(exercise.id)}
                onLogged={(set) => {
                  const rest = restAfterSet(exercises, exercise.id, { failure: set.tag === 'failure', older: !!block?.older })
                  // In a superset, go straight to the next exercise; rest after the last.
                  setNow(rest === null ? exercises[i + 1].id : exercises.length > 1 ? exercises[0].id : null)
                  setRestEnds(rest === null ? null : Date.now() + rest * 1000)
                }}
              />
            )
          })
          if (exercises.length < 2) return cards
          return (
            <section key={group.join('+')} className="superset" aria-label={`Superset: ${exercises.map((e) => e.name).join(' and ')}`}>
              <p className="superset-head">Superset: do one set of each, then rest.</p>
              {now && group.includes(now) && <p className="superset-now" role="status">Now do {exerciseById.get(now)?.name}</p>}
              {group.slice(1).map((id, j) => (
                <PairWarning key={id} a={group[j]} b={id} />
              ))}
              {cards}
            </section>
          )
        })}
        {cardioIds.map((id) => (
          <CardioLog key={id} store={store} session={session} cardio={cardioById.get(id)!} onChange={setSession} onDetail={() => setDetail(id)} />
        ))}
        <button className="add" onClick={() => setPicking(true)}>+ Add exercise</button>
        {addingCardio ? (
          <CardioPicker
            onClose={() => setAddingCardio(false)}
            onPick={(c) => {
              if (!all.includes(c.id)) setExtra((x) => [...x, c.id])
              setAddingCardio(false)
            }}
          />
        ) : (
          <button className="add" onClick={() => setAddingCardio(true)}>+ Add cardio</button>
        )}
        {copying ? (
          <CopyWorkout
            store={store}
            today={session.performedOn}
            onClose={() => setCopying(false)}
            onCopy={(c) => {
              setCopied(c)
              setExtra((x) => [...x, ...[...c.keys()].filter((id) => !ids.includes(id))])
              setCopying(false)
            }}
          />
        ) : (
          <button className="add" onClick={() => setCopying(true)}>Copy a past workout</button>
        )}
        {session.sets.length > 0 && <ShareWorkout load={async () => session} />}
        <WorkoutNote store={store} session={session} />
        <DeleteWorkout store={store} session={session} onDeleted={onClose} />
      </section>
    </>
  )
}

/** What a soreness answer does, shown once it is saved (T-174). */
const HEALED_SAVED: Record<Recovery, string> = {
  never: 'Saved: never got sore. If you get stronger today, next week can add sets.',
  healedEarly: 'Saved: healed a while ago. If you get stronger today, next week can add sets.',
  onTime: 'Saved: healed just in time. That is the right amount of work.',
  stillSore: 'Saved: still sore. Warm up well. If your sets feel weak, stop one set early. Next week’s sets won’t go up.',
}

const HEALED: [Recovery, string][] = [
  ['never', 'Never got sore'],
  ['healedEarly', 'Healed a while ago'],
  ['onTime', 'Healed just in time'],
  ['stillSore', 'Still sore'],
]

/** "How did your chest heal since last time?" at the muscle's first set, as
 * in RP: soreness shows a day or two after a workout (T-082g). */
function HealedQuestion({ muscle, onAnswer }: { muscle: Muscle; onAnswer: (r: Recovery) => void }) {
  const name = MUSCLE_NAMES[muscle].toLowerCase()
  return (
    <div className="choice healed" role="group" aria-label={`How did your ${name} heal since last time?`}>
      <span className="muted">How did your {name} heal since last time?</span>
      {HEALED.map(([r, label]) => (
        <button key={r} className="chip" onClick={() => onAnswer(r)}>
          {label}
        </button>
      ))}
    </div>
  )
}

/** The two light-week choices (T-082n). */
const LIGHT_LOADS: [LightLoad, string][] = [
  ['week1', 'Week-1 weights'],
  ['same', 'Same weight, 3 reps left'],
]

/** Days of workouts read for the "last trained" hint in the picker (T-176). */
const LAST_TRAINED_DAYS = 14

/** Past sessions read per exercise: enough for the plateau check (T-082e). */
const HISTORY_SESSIONS = PLATEAU_SESSIONS + 3
/** Beginners read more, to see if a lift is new in the last 8 weeks (T-082j). */
const BEGINNER_SESSIONS = 30

function ExerciseLog({
  store,
  session,
  exercise,
  plan,
  block,
  lightLoad = 'week1',
  warm,
  firstIsolation,
  weekly,
  askHealed,
  healed,
  quick,
  others,
  current,
  superset,
  onChange,
  onDetail,
  onRemove,
  startOpen = true,
  move,
  saveSetting,
  copied,
  onLogged,
}: {
  store: WorkoutStore
  session: Session
  exercise: Exercise
  plan?: PlanExercise
  block?: Block
  /** The light-week weights the person picked (T-082n). */
  lightLoad?: LightLoad
  /** An earlier exercise today trains the same muscle (T-082c). */
  warm?: boolean
  /** The first one-joint move for its muscle today (T-082k). */
  firstIsolation?: boolean
  /** Sets a week for this exercise's muscle, and today's exercises (T-082e). */
  weekly?: number
  /** Asks how the muscle healed since last time; absent when not to ask (T-082g). */
  askHealed?: (r: Recovery) => void
  /** The soreness answer given today, shown as a saved note (T-174). */
  healed?: Recovery
  /** How hard and pump for the muscle, at its last planned set (T-175). */
  quick?: { answer: QuickAnswer; onAnswer: (a: QuickAnswer) => void }
  others: string[]
  /** The exercise to do now in a superset. */
  current?: boolean
  /** Link with the next exercise; absent for the last one. */
  superset?: { on: boolean; toggle: () => void }
  onChange: (s: Session) => void
  /** Opens this exercise's history and graph. */
  onDetail: () => void
  /** Takes it out of this workout; absent once it has sets (T-130). */
  onRemove?: () => void
  /** Cards start folded, except the first one with sets still to do (T-171). */
  startOpen?: boolean
  /** Its place in the workout, to drag it up or down (T-171). */
  move?: { index: number; count: number; onMove: (from: number, to: number) => void }
  /** Saves own step, rest and notes; absent when they can't be saved (T-112). */
  saveSetting?: (s: ExerciseSetting) => Promise<void>
  /** Sets copied from a past workout, to fill the boxes set by set (T-113). */
  copied?: Copied
  /** Starts the rest timer. */
  onLogged: (set: SetLog) => void
}) {
  const deload = !!block && isDeloadWeek(block.week, block.hardWeeks)
  // Weights are saved in kg and shown in the person's unit (T-101).
  const unit = useWeightUnit()
  const show = (kg: number) => String(shownWeight(kg, unit))
  const [history, setHistory] = useState<PastSession[] | null>(null)
  const [weight, setWeight] = useState('')
  const [reps, setReps] = useState('')
  const [rir, setRir] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [tag, setTag] = useState<SetTag | null>(null)
  const [note, setNote] = useState<string | null>(null)
  // Myo-reps mini-sets, typed as "5 4 4" (T-111).
  const [mini, setMini] = useState('')
  const [settingsOpen, setSettingsOpen] = useState(false)
  // A folded card shows one line; typed boxes keep their values (T-171).
  const [folded, setFolded] = useState(!startOpen)
  // The next exercise in a superset opens when its turn comes.
  useEffect(() => {
    if (current) setFolded(false)
  }, [current])
  // The logged set being changed in the boxes above, and what the boxes held before (T-173).
  const [editing, setEditing] = useState<{ set: SetLog; before: Boxes } | null>(null)
  // The last set removed, so it can be put back (T-123).
  const [removed, setRemoved] = useState<SetLog | null>(null)
  /** Earlier days with this exercise, for "New record" (T-044b); null until loaded or offline. */
  const [past, setPast] = useState<StrengthSession[] | null>(null)
  const [record, setRecord] = useState<{ setId: string; text: string } | null>(null)

  const range: [number, number] = plan ? [plan.repMin, plan.repMax] : exercise.isolation ? [10, 15] : [6, 10]
  // The light week's sets, weight and reps left (T-082n).
  const lastWorking = (h: PastSession[] | null) => workingSets(h?.[0]?.sets ?? [])[0]
  const light = (h: PastSession[] | null) =>
    deload && plan ? lightWeek({ sets: plan.sets, load: lightLoad, beginner: !!block?.beginner, lastWeightKg: lastWorking(h)?.weightKg ?? null }) : null
  // Reps left to aim for; 2 when the session follows no plan (T-082b).
  const aim = light(history)?.rir ?? (block ? targetRir(block.week, block.hardWeeks, exercise.isolation, false, block.older) : 2)
  // No plateau advice or weight increases in a deload week.
  const advise = (h: PastSession[]) => {
    if (deload) return { next: null, plateau: null }
    // Plateau advice reads weight as load, so assisted machines skip it (T-117).
    const plateau = exercise.assisted ? null : plateauCheck({
      history: h.map((x) => ({ performedOn: x.performedOn, sets: workingSets(x.sets) })).filter((x) => x.sets.length),
      repRange: range,
      increment: exercise.increment,
      weeklySets: weekly === undefined ? undefined : Math.round(weekly * 10) / 10,
      mavLow: LANDMARKS[exercise.primary].mavLow,
      swapName: similarExercise(exercise, new Set(others))?.name,
      today: session.performedOn,
    })
    // A plateau with a missed target swaps the step for a lighter session (T-082e).
    const next = plateau?.action === 'lighter' ? { weight: plateau.weight, targetReps: range[0], why: plateau.why } : suggestNext(h, exercise, range, aim, session.performedOn, block?.beginner ? { complete: h.length < BEGINNER_SESSIONS } : undefined)
    return { next, plateau }
  }
  const advice = history ? advise(history) : null
  const suggestion = advice?.next ?? null
  const plateauNote = advice?.plateau && advice.plateau.action !== 'lighter' ? advice.plateau.why : null

  // Picking "Same weight" in a light week fills an empty weight box (T-082n).
  useEffect(() => {
    const w = light(history)?.weightKg
    if (w) setWeight((x) => x || show(w))
  }, [lightLoad]) // eslint-disable-line react-hooks/exhaustive-deps

  // A copied workout replaces whatever was in the boxes (T-113).
  useEffect(() => {
    const first = copied?.sets[0]
    if (!first) return
    setWeight(show(first.weightKg))
    setReps(String(first.reps))
  }, [copied]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let live = true
    store.history(exercise.id, session.performedOn, block?.beginner ? BEGINNER_SESSIONS : HISTORY_SESSIONS).then(
      (h) => {
        if (!live) return
        setHistory(h)
        const s = advise(h).next
        // Otherwise start from last time's first working set; in a light week
        // only when the person keeps the same weight (T-082n).
        const last = deload && !light(h)?.weightKg ? undefined : lastWorking(h)
        const fill = s ? { weight: s.weight, reps: s.targetReps } : last ? { weight: last.weightKg, reps: last.reps } : null
        if (fill) {
          setWeight((w) => w || show(fill.weight))
          setReps((r) => r || String(fill.reps))
        }
      },
      () => live && setHistory([]),
    )
    return () => {
      live = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store, exercise.id, session.performedOn])

  useEffect(() => {
    let live = true
    // Offline there is no record note; the set still saves.
    store.exerciseHistory(exercise.id).then(
      (h) => live && setPast(h.filter((p) => p.performedOn < session.performedOn)),
      () => {},
    )
    return () => {
      live = false
    }
  }, [store, exercise.id, session.performedOn])

  const { pending } = useSync(store.sync)
  const done = session.sets.filter((s) => s.exerciseId === exercise.id).sort((a, b) => a.setIndex - b.setIndex)
  // Once a block, the last set goes all out to check reps left (T-082k).
  const repOut =
    !!block &&
    !!plan &&
    history !== null &&
    repOutDue({
      week: block.week,
      deload,
      isolation: exercise.isolation,
      firstForMuscle: !!firstIsolation,
      doneThisBlock: history.some((h) => (!block.startedOn || h.performedOn >= block.startedOn) && h.sets.some((x) => x.tag === 'failure')),
    })
  const doneWorking = done.filter((s) => s.tag !== 'warmup')
  const outSet = repOut ? doneWorking.find((s) => s.tag === 'failure') : undefined
  const outBefore = outSet ? doneWorking[doneWorking.indexOf(outSet) - 1] : undefined
  const outResult = outSet && outBefore ? repOutCheck({ repsOut: outSet.reps, repsBefore: outBefore.reps, rirBefore: outBefore.rir ?? aim }) : null
  const outNow = !!(repOut && !outSet && plan && doneWorking.length >= plan.sets - 1)
  // The all-out set is marked "to failure", with no reps left.
  useEffect(() => {
    if (!outNow) return
    setTag((t) => t ?? 'failure')
    setRir('0')
  }, [outNow])
  // Warm-ups build to the suggested weight, or last time's first working set (T-082c).
  const lastSet = history ? workingSets(history[0]?.sets ?? [])[0] : undefined
  const working = suggestion ? { weight: suggestion.weight, reps: suggestion.targetReps } : lastSet ? { weight: lastSet.weightKg, reps: lastSet.reps } : null
  const warmup =
    working && workingSets(done).length === 0 && !exercise.assisted
      ? warmupSets({ workingKg: working.weight, workingReps: working.reps, equipment: exercise.equipment, isolation: exercise.isolation, warm: !!warm, increment: exercise.increment })
      : null

  const log = async () => {
    setRemoved(null)
    const w = toKg(Number(weight.replace(',', '.')), unit)
    const r = Number(reps)
    const x = rir.trim() === '' ? null : Number(rir)
    const miniReps = tag === 'myo' ? parseMiniReps(mini) : null
    const total = r + (miniReps ?? []).reduce((a, b) => a + b, 0)
    const problem =
      weight.trim() === '' || reps.trim() === ''
        ? 'Enter weight and reps.'
        : tag === 'myo' && !miniReps
          ? 'Enter the mini-set reps, like 5 4 4. Each is 1 to 30 reps.'
          : checkSet(w, total, x)
    setError(problem)
    if (problem) return
    setBusy(true)
    const extra = { ...(tag ? { tag } : {}), ...(miniReps ? { miniReps } : {}), ...(note?.trim() ? { note: note.trim() } : {}) }
    if (editing) {
      try {
        await change(editing.set, { exerciseId: exercise.id, setIndex: editing.set.setIndex, weightKg: w, reps: total, rir: x, ...extra })
        fill(editing.before)
        setEditing(null)
      } catch {
        setError('Couldn’t change the set. Check your connection and try again.')
      } finally {
        setBusy(false)
      }
      return
    }
    try {
      const nextIndex = done.reduce((m, s) => Math.max(m, s.setIndex + 1), 0)
      const saved = await store.addSet(session.id, { exerciseId: exercise.id, setIndex: nextIndex, weightKg: w, reps: total, rir: x, ...extra })
      onChange({ ...session, sets: [...session.sets, saved] })
      const beat = past && (exercise.assisted ? assistedNewRecord(past, done, saved, unit) : newRecord(past, done, saved, unit)?.text)
      setRecord(beat ? { setId: saved.id, text: beat } : null)
      if (beat) buzzForWin()
      // Weight and reps stay for the next set; the tag and note were for this one.
      // After a warm-up, the working weight comes back.
      if (tag === 'warmup' && working) {
        setWeight(show(working.weight))
        setReps(String(working.reps))
      }
      // A copied workout fills the next set's boxes (T-113).
      const nextCopy = copied?.sets[done.length + 1]
      if (nextCopy && tag !== 'warmup') {
        setWeight(show(nextCopy.weightKg))
        setReps(String(nextCopy.reps))
      }
      setTag(null)
      setNote(null)
      setMini('')
      onLogged(saved)
    } catch {
      setError('Couldn’t save the set. Check your connection and try again.')
    } finally {
      setBusy(false)
    }
  }

  /** − and + : weight by the exercise's usual jump, reps by one; never below 0. */
  const step = (value: string, by: number, set: (v: string) => void) => {
    const n = Number(value.replace(',', '.')) || 0
    set(String(Math.max(0, Math.round((n + by) * 100) / 100)))
  }

  // The boxes as they are, to put back after a change.
  const boxes = (): Boxes => ({ weight, reps, rir, tag, note, mini })
  const fill = (b: Boxes) => {
    setWeight(b.weight)
    setReps(b.reps)
    setRir(b.rir)
    setTag(b.tag)
    setNote(b.note)
    setMini(b.mini)
  }
  // ✎ fills the boxes with a logged set, to change it there (T-173).
  const startEdit = (s: SetLog) => {
    const minis = s.miniReps ?? []
    const before = editing?.before ?? boxes()
    setEditing({ set: s, before })
    fill({
      weight: show(s.weightKg),
      reps: String(s.reps - minis.reduce((a, b) => a + b, 0)),
      rir: s.rir === null ? '' : String(s.rir),
      tag: s.tag ?? null,
      note: s.note ?? null,
      mini: minis.join(' '),
    })
    setError(null)
    setRemoved(null)
  }
  const stopEdit = () => {
    if (editing) fill(editing.before)
    setEditing(null)
    setError(null)
  }
  // A changed set is saved as a new one in the same place, then the old one goes.
  // Saving first means a failed change never loses the set.
  const change = async (old: SetLog, next: NewSet) => {
    const saved = await store.addSet(session.id, next)
    try {
      await store.removeSet(old.id)
    } catch (e) {
      await store.removeSet(saved.id).catch(() => {})
      throw e
    }
    onChange({ ...session, sets: session.sets.map((s) => (s.id === old.id ? saved : s)) })
    if (record?.setId === old.id) setRecord(null)
  }

  const remove = async (id: string) => {
    try {
      await store.removeSet(id)
      setRemoved(session.sets.find((s) => s.id === id) ?? null)
      onChange({ ...session, sets: session.sets.filter((s) => s.id !== id) })
      if (record?.setId === id) setRecord(null)
    } catch {
      setError('Couldn’t remove that set. Try again.')
    }
  }

  const putBack = async () => {
    if (!removed) return
    const set: Partial<SetLog> = { ...removed }
    delete set.id
    try {
      const saved = await store.addSet(session.id, set as NewSet)
      setRemoved(null)
      onChange({ ...session, sets: [...session.sets, saved] })
    } catch {
      setError('Couldn’t put the set back. Try again.')
    }
  }

  return (
    <section className={current ? 'exercise current' : 'exercise'} aria-label={exercise.name} data-reorder-row>
      <header>
        {move && <DragHandle label={exercise.name} index={move.index} count={move.count} onMove={move.onMove} />}
        <h3>
          <button className="fold" aria-expanded={!folded} onClick={() => setFolded(!folded)}>
            {exercise.name}
          </button>
        </h3>
        {(plan || folded) && (
          <span className="muted ex-sub">
            {plan && `${plan.sets} × ${plan.repMin}–${plan.repMax}`}
            {plan && folded && ' · '}
            {folded && doneText(session.sets.filter((s) => s.exerciseId === exercise.id).length)}
          </span>
        )}
        <button className="link history-link" aria-label={`History and graph for ${exercise.name}`} onClick={onDetail}>
          History
        </button>
        {saveSetting && (
          <button className="link" aria-label={`Settings for ${exercise.name}`} aria-expanded={settingsOpen} onClick={() => setSettingsOpen(!settingsOpen)}>
            Settings
          </button>
        )}
        {onRemove && (
          <button className="link remove-exercise" aria-label={`Remove ${exercise.name} from this workout`} onClick={onRemove}>
            ✕
          </button>
        )}
      </header>
      <div className="exercise-body" hidden={folded}>
        {settingsOpen && saveSetting && <ExerciseSettings exerciseId={exercise.id} onSave={saveSetting} onClose={() => setSettingsOpen(false)} />}
        {exercise.setupNote && <p className="muted setup-note">Setup: {exercise.setupNote}</p>}
        <a className="link watch-how" href={techniqueSearchUrl(exercise.name)} target="_blank" rel="noopener noreferrer" aria-label={`Watch how to do ${exercise.name} on YouTube`}>
          Watch how ↗
        </a>
        {exercise.assisted && <p className="muted">The weight here is help. Less help is progress.</p>}
        {copied && <p className="muted">Copied from {new Date(copied.from + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}: {describeSets(copied.sets, unit, exercise.assisted)}</p>}
        {superset && (
          <button className="chip superset-link" aria-label={`Superset ${exercise.name} with the next exercise`} aria-pressed={superset.on} onClick={superset.toggle}>
            {superset.on ? 'End superset' : 'Superset with next'}
          </button>
        )}
        {askHealed && history && history.length > 0 && <HealedQuestion muscle={exercise.primary} onAnswer={askHealed} />}
        {healed && <p className="muted healed-saved" role="status">✓ {HEALED_SAVED[healed]}</p>}
        {history && history[0] && workingSets(history[0].sets).length > 0 && <p className="muted">Last time: {describeSets(workingSets(history[0].sets), unit, exercise.assisted)}</p>}
        {deload && plan && <p className="suggest">{deloadAdvice(plan.sets, exercise.primary, light(history) ?? undefined)}</p>}
        {block && !deload && (
          <p className="muted">
            {(() => {
              const rir = targetRir(block.week, block.hardWeeks, exercise.isolation, false, block.older)
              return rir === 0 ? 'Last hard week: take the final set close to failure.' : `Stop each set about ${rir} rep${rir > 1 ? 's' : ''} short of failure.`
            })()}
          </p>
        )}
        {outNow && (
          <p className="suggest rep-out">
            Last set: do as many good reps as you can. <span className="muted">This checks your reps left.</span>{' '}
            {tag !== 'failure' && <button className="link" onClick={() => setTag('failure')}>Mark it to failure</button>}
          </p>
        )}
        {outResult && <p className="suggest" role="status">{outResult.why}</p>}
        {suggestion && (
          <p className="suggest">
            Try {weightText(suggestion.weight, unit)}{exercise.assisted ? ' help' : ''} × {suggestion.targetReps}. <span className="muted">{suggestion.why}</span>
          </p>
        )}
        {plateauNote && <p className="muted plateau">{plateauNote}</p>}
        {warmup && warmup.sets.length > 0 && (
          <div className="warmups">
            <p className="muted">Warm-up first. {warmup.why}</p>
            {warmup.sets.map((w, i) => (
              <button
                key={i}
                className="chip"
                aria-label={`Warm-up ${i + 1} for ${exercise.name}: ${weightText(w.weight, unit)} × ${w.reps}`}
                onClick={() => {
                  setWeight(show(w.weight))
                  setReps(String(w.reps))
                  setTag('warmup')
                }}
              >
                {weightText(w.weight, unit)} × {w.reps}
              </button>
            ))}
          </div>
        )}
        <ol className="sets">
          {done.map((s, i) => (
            <li key={s.id} className={editing?.set.id === s.id ? 'being-changed' : undefined}>
              <span>
                Set {i + 1}: {weightText(s.weightKg, unit)}{exercise.assisted ? ' help' : ''} × {s.reps}{s.rir !== null ? ` · ${s.rir} reps left` : ''}
                {s.tag ? ` · ${SET_TAGS.find((t) => t.tag === s.tag)!.shown}` : ''}
                {myoText(s) ? ` (${myoText(s)})` : ''}
                {pending.has(s.id) && <span className="muted"> · Waiting for internet</span>}
                {s.note && <small className="muted set-note">{s.note}</small>}
              </span>
              <span className="set-actions">
                <button className="link" aria-label={`Change set ${i + 1} of ${exercise.name}`} aria-pressed={editing?.set.id === s.id} onClick={() => startEdit(s)}>
                  ✎
                </button>
                <button className="link" aria-label={`Remove set ${i + 1} of ${exercise.name}`} onClick={() => void remove(s.id)}>✕</button>
              </span>
            </li>
          ))}
        </ol>
        {removed && (
          <p className="undo-row" role="status">
            Set removed.{' '}
            <button className="link" onClick={() => void putBack()}>Undo</button>
          </p>
        )}
        {editing && (
          <p className="editing-note" role="status">
            Changing set {done.findIndex((s) => s.id === editing.set.id) + 1}. Fix it below, then save.{' '}
            <button className="link" onClick={stopEdit}>Cancel</button>
          </p>
        )}
        <div className={editing ? 'set-row editing' : 'set-row'}>
          <span className="stepper">
            <button className="step" aria-label={`Less weight for ${exercise.name}`} onClick={() => step(weight, -stepIn(exercise.increment, unit), setWeight)}>−</button>
            <input aria-label={`${exercise.name} weight (${unit})`} placeholder={unit} inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} />
            <button className="step" aria-label={`More weight for ${exercise.name}`} onClick={() => step(weight, stepIn(exercise.increment, unit), setWeight)}>+</button>
          </span>
          <span className="stepper">
            <button className="step" aria-label={`Fewer reps for ${exercise.name}`} onClick={() => step(reps, -1, setReps)}>−</button>
            <input aria-label={`${exercise.name} reps`} placeholder="reps" inputMode="numeric" value={reps} onChange={(e) => setReps(e.target.value)} />
            <button className="step" aria-label={`More reps for ${exercise.name}`} onClick={() => step(reps, 1, setReps)}>+</button>
          </span>
          <input aria-label={`${exercise.name} reps left`} placeholder="Left" inputMode="numeric" value={rir} onChange={(e) => setRir(e.target.value)} />
          <button className="primary" disabled={busy} onClick={log}>{editing ? 'Save change' : 'Log set'}</button>
        </div>
        {record && (
          <p className="record" role="status">
            🏆 {record.text}
          </p>
        )}
        {exercise.equipment === 'barbell' && <PlateHint weight={weight} unit={unit} />}
        <div className="set-extras">
          {SET_TAGS.map((t) => (
            <button key={t.tag} className="chip" aria-pressed={tag === t.tag} onClick={() => setTag(tag === t.tag ? null : t.tag)}>
              {t.label}
            </button>
          ))}
          {note === null ? (
            <button className="link" onClick={() => setNote('')}>+ Note</button>
          ) : (
            <input aria-label={`${exercise.name} set note`} placeholder="Note for this set" maxLength={MAX_SET_NOTE} value={note} onChange={(e) => setNote(e.target.value)} />
          )}
        </div>
        {tag === 'myo' && (
          <div className="myo">
            <p className="muted">Myo-reps: one hard start set, then mini-sets of 3 to 5 reps. Rest about 5 deep breaths between them. Put the start set in reps above.</p>
            <input aria-label={`${exercise.name} mini-set reps`} placeholder="Mini-sets, like 5 4 4" value={mini} onChange={(e) => setMini(e.target.value)} />
          </div>
        )}
        {quick && <QuickFeedback muscle={exercise.primary} {...quick} />}
        {error && <p className="error" role="alert">{error}</p>}
      </div>
    </section>
  )
}

/** "How hard was your chest?" and pump, right after its last set (T-175, as
 * in RP). Kept until the end sheet, where the answers are already filled in. */
function QuickFeedback({ muscle, answer, onAnswer }: { muscle: Muscle; answer: QuickAnswer; onAnswer: (a: QuickAnswer) => void }) {
  const name = MUSCLE_NAMES[muscle]
  return (
    <div className="quick-feedback">
      <div className="choice" role="group" aria-label={`${name} done: how hard?`}>
        <span className="muted">{name} done. How hard was it?</span>
        {EFFORT.map(([v, label]) => (
          <button key={v} className="chip" aria-pressed={answer.effort === v} onClick={() => onAnswer({ effort: v })}>
            {label}
          </button>
        ))}
      </div>
      <div className="choice" role="group" aria-label={`${name} done: pump?`}>
        <span className="muted">Pump? (you can skip this)</span>
        {PUMP.map(([v, label]) => (
          <button key={v} className="chip" aria-pressed={answer.pump === v} onClick={() => onAnswer({ pump: answer.pump === v ? undefined : v })}>
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}

/** What the set boxes hold, kept while a logged set is being changed (T-173). */
interface Boxes {
  weight: string
  reps: string
  rir: string
  tag: SetTag | null
  note: string | null
  mini: string
}

const doneText = (n: number) => (n === 1 ? '1 set done' : `${n} sets done`)

/** Plates for each side of a 20 kg (or 45 lb) bar, under a barbell exercise (T-044). */
function PlateHint({ weight, unit }: { weight: string; unit: WeightUnit }) {
  const w = Number(weight.replace(',', '.'))
  if (!weight.trim() || !(w > 0)) return null
  const gym = gymFor(unit)
  const load = platesFor(w, gym.bars[0], gym.plates, unit)
  return (
    <p className="muted plate-hint">
      {load.perSide.length > 0 ? `Each side of a ${gym.bars[0]} ${unit} bar: ${describePlates(load.perSide, unit)}.` : ''} {load.reason}
    </p>
  )
}
