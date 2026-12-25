import { useSubPage } from '../ui/fullScreen'
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { takeShortcut } from '../shortcuts'
import { MenuRow } from '../ui/MenuRow'
import { ICONS } from '../ui/icons'
import { isFinished, readEnd } from './workoutClock'
import { localDate } from '../log/types'
import type { ExerciseLibrary } from './ExercisePicker'
import type { ExerciseStore } from './exerciseStore'
import { customExercise, customExercises, allSettings, setCustomExercises, setExerciseSettings, type Exercise } from './exercises'
import { PlanEditor } from './PlanEditor'
import { BlockView } from './BlockView'
import { blockCycleWeek, blockWeek, blockWeekByWorkouts, isDeloadWeek, shortWeek, nextPlanDay, skipNote, weekLabel, weeklySets, workoutsInBlock } from './progression'
import { RecordsView } from './RecordsView'
import { ReviewView } from './ReviewView'
import { SessionView } from './SessionView'
import { SkipView } from './SkipView'
import { SuggestPlan, type TrainingAnswers } from './SuggestPlan'
import { ReadyPlans } from './ReadyPlans'
import { SyncNote } from '../sync/SyncNote'
import type { Plan, PlanDay, Session, SessionSummary, WorkoutStore } from './types'
import { shiftDate } from '../log/types'
import { readShortWeekNo, saveShortWeekNo } from './shortWeekAsk'
import { ageOn } from '../profile/types'
import { OLDER_AGE } from '../engine/training'
import { owner, trainingChips } from '../profile/chips'
import '../log/log.css'
import './training.css'

// Only opened once, so it loads when asked for (T-045).
import type { FriendStore } from '../friends/store'
import { useFeature } from '../features'
import { Skeleton } from '../ui/Skeleton'
import { doneThisWeek } from './workoutsHome'
const Friends = lazy(() => import('../friends/Friends').then((m) => ({ default: m.Friends })))
const ImportWorkouts = lazy(() => import('./ImportWorkouts').then((m) => ({ default: m.ImportWorkouts })))

type View =
  | { kind: 'home' }
  | { kind: 'plan'; plan: Plan }
  | { kind: 'review'; plan: Plan }
  | { kind: 'block'; plan: Plan }
  /** `fromRecords`: opened from the calendar, so closing goes back there (T-128). */
  | { kind: 'session'; session: Session; fromRecords?: boolean }
  | { kind: 'start' }
  | { kind: 'skip'; plan: Plan; day: PlanDay }
  | { kind: 'records' }
  | { kind: 'suggest'; build?: boolean }
  | { kind: 'ready' }
  | { kind: 'import' }
  | { kind: 'friends' }

/** How far back a past workout can be logged (T-126). */
const PAST_DAYS = 365

const shortDate = (iso: string) => new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })

/** Swaps one own exercise in the list known to search, plans and logs. */
function replaceCustom(id: string, change: (e: Exercise) => Exercise) {
  setCustomExercises(customExercises().map((x) => (x.id === id ? change(x) : x)))
}

export function Workouts({
  store,
  exercises,
  today = localDate(),
  answers,
  userId,
  name,
  friends,
}: {
  store: WorkoutStore
  exercises?: ExerciseStore
  today?: string
  /** Onboarding answers for "Suggest a plan" (T-041a). */
  answers?: TrainingAnswers
  /** The signed-in person, to tell their own plan changes from their coach's (T-026d). */
  userId?: string
  /** The person's name, for "Riya’s plans" (T-159). */
  name?: string
  /** Follow friends and see their workouts (T-145). */
  friends?: FriendStore
}) {
  const friendsOn = useFeature('friends')
  const [plans, setPlans] = useState<Plan[] | null>(null)
  // Plans whose "count it as your light week?" got a No today (T-198).
  const [saidNo, setSaidNo] = useState<Set<string>>(new Set())
  const [favourites, setFavourites] = useState<Set<string>>(new Set())
  const [sessions, setSessions] = useState<Session[]>([])
  // Workouts since the oldest block began; null when they couldn't load (T-107).
  const [blockWorkouts, setBlockWorkouts] = useState<SessionSummary[] | null>(null)
  const [view, setView] = useState<View>(() => (takeShortcut('workout') ? { kind: 'start' } : { kind: 'home' }))
  useSubPage(view.kind !== 'home' && view.kind !== 'session')
  // The day a new workout is logged on; an earlier day for a past workout (T-126).
  const [on, setOn] = useState(today)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      // Own exercises and favourites are extras: without them the log still works.
      const [p, s, own, favs, settings] = await Promise.all([
        store.plans(),
        store.sessionsOn(today),
        exercises ? exercises.custom().catch(() => null) : null,
        exercises ? exercises.favourites().catch(() => null) : null,
        exercises ? exercises.settings().catch(() => null) : null,
      ])
      if (own) setCustomExercises(own.map((x) => customExercise(x.id, x)))
      if (settings) setExerciseSettings(settings)
      if (favs) setFavourites(new Set(favs))
      setPlans(p)
      setSessions(s)
      setError(null)
      // One read for every plan's block. Without it, weeks fall back to dates.
      const from = p.map((x) => x.blockStartedOn ?? today).sort()[0]
      setBlockWorkouts(from && from <= today ? await store.summaries(from, today).catch(() => null) : [])
    } catch {
      setPlans([])
      setError('Couldn’t load your workouts. Check your connection.')
    }
  }, [store, exercises, today])

  const library = useMemo<ExerciseLibrary | undefined>(
    () =>
      exercises && {
        favourites,
        async setFavourite(id, on) {
          const next = new Set(favourites)
          if (on) next.add(id)
          else next.delete(id)
          setFavourites(next)
          try {
            await exercises.setFavourite(id, on)
          } catch (err) {
            setFavourites(favourites)
            throw err
          }
        },
        async addCustom(e) {
          const row = await exercises.addCustom(e)
          const saved = customExercise(row.id, row)
          setCustomExercises([saved, ...customExercises()])
          return saved
        },
        async addCustomMany(list) {
          const rows = exercises.addCustomMany ? await exercises.addCustomMany(list) : await Promise.all(list.map((e) => exercises.addCustom(e)))
          const saved = rows.map((row) => customExercise(row.id, row))
          setCustomExercises([...saved, ...customExercises()])
          return saved
        },
        async updateCustom(id, e) {
          const row = await exercises.updateCustom(id, e)
          const saved = customExercise(row.id, row)
          replaceCustom(id, () => saved)
          return saved
        },
        async saveSetting(s) {
          await exercises.saveSetting(s)
          const others = allSettings().filter((x) => x.exerciseId !== s.exerciseId)
          setExerciseSettings(s.stepKg || s.restSec || s.note || s.goalKg ? [...others, s] : others)
        },
        async setHidden(id, hidden) {
          await exercises.setHidden(id, hidden)
          replaceCustom(id, (x) => {
            const copy = { ...x }
            if (hidden) copy.hidden = true
            else delete copy.hidden
            return copy
          })
        },
      },
    [exercises, favourites],
  )

  useEffect(() => {
    void load()
  }, [load])

  const dayOf = (id: string | null): PlanDay | undefined => plans?.flatMap((p) => p.days).find((d) => d.id === id)
  const planOf = (dayId: string | null) => plans?.find((p) => p.days.some((d) => d.id === dayId))
  const weekOf = (p: Plan) => {
    const startedOn = p.blockStartedOn ?? today
    const week = !blockWorkouts
      ? blockWeek(startedOn, today) + (p.blockStartWeek ?? 1) - 1
      : blockWeekByWorkouts({ startedOn, today, done: workoutsInBlock(p, blockWorkouts, today), daysPerWeek: p.days.length, startWeek: p.blockStartWeek })
    return blockCycleWeek(week, p.hardWeeks ?? 4)
  }
  const nextOf = (p: Plan) => nextPlanDay(p, blockWorkouts ?? [])
  // The plan day after this one, for the finish screen (T-155).
  const nextAfter = (dayId: string | null) => {
    const p = planOf(dayId)
    return p && p.days.length > 1 ? nextPlanDay(p, [{ planDayId: dayId }])?.name : undefined
  }
  // This plan's skips in the last 7 days, for the week review (T-110).
  const skipsOf = (p: Plan) => {
    const days = new Set(p.days.map((d) => d.id))
    return (blockWorkouts ?? []).filter((w) => w.skipped && w.planDayId && days.has(w.planDayId) && w.performedOn >= shiftDate(today, -6))
  }
  // 60 and over: gentler big lifts and defaults (T-082l).
  const age = answers?.birthDate ? ageOn(answers.birthDate, today) : null
  const older = age !== null && age >= OLDER_AGE
  const blockOf = (p?: Plan) => (p ? { week: weekOf(p), hardWeeks: p.hardWeeks ?? 4, beginner: answers?.experience === 'beginner', startedOn: p.blockStartedOn, older } : undefined)
  const weeklyOf = (p?: Plan) => (p ? weeklySets(p) : undefined)

  const start = async (day: PlanDay | null) => {
    try {
      const session = await store.startSession(on <= today && on >= earliest ? on : today, day)
      setOn(today)
      setView({ kind: 'session', session })
    } catch {
      setError('Couldn’t start the workout. Check your connection.')
      setView({ kind: 'home' })
    }
  }

  const earliest = shiftDate(today, -PAST_DAYS)

  // A week off or a half week: ask if it counts as the light week (T-198).
  const shortWeekOf = (p: Plan) => {
    if (!blockWorkouts || !p.id || saidNo.has(p.id)) return null
    const no = readShortWeekNo(p.id)
    if (no && no > shiftDate(today, -7)) return null
    const days = new Set(p.days.map((d) => d.id))
    const dates = blockWorkouts.filter((w) => !w.skipped && w.planDayId && days.has(w.planDayId)).map((w) => w.performedOn)
    return shortWeek({ startedOn: p.blockStartedOn ?? today, today, dates, daysPerWeek: p.days.length, week: weekOf(p), hardWeeks: p.hardWeeks ?? 4 })
  }
  const keepWeek = (p: Plan) => {
    saveShortWeekNo(p.id!, today)
    setSaidNo(new Set(saidNo).add(p.id!))
  }
  // Skip the light week: the next block starts at week 1 today (T-197).
  const skipLight = async (p: Plan) => {
    try {
      await store.startBlock(p.id!, today)
      await load()
    } catch {
      setError('Couldn’t save. Check your connection and try again.')
    }
  }
  const back = () => {
    setView({ kind: 'home' })
    void load()
  }

  // Takes back a skip, so the plan's next day comes back (T-123).
  const unskip = async (s: Session) => {
    try {
      await store.deleteSession(s.id)
      void load()
    } catch {
      setError('Couldn’t undo the skip. Check your connection.')
    }
  }

  if (view.kind === 'plan') {
    return (
      <main className="log">
        <PlanEditor
          library={library}
          history={{ store, today }}
          initial={view.plan}
          onClose={() => setView({ kind: 'home' })}
          onSave={async (p) => {
            await store.savePlan(p)
            back()
          }}
          onDelete={
            view.plan.id
              ? async () => {
                  await store.deletePlan(view.plan.id!)
                  back()
                }
              : undefined
          }
        />
      </main>
    )
  }

  if (view.kind === 'review') {
    return (
      <main className="log">
        <ReviewView store={store} plan={view.plan} today={today} week={weekOf(view.plan)} skips={skipNote(skipsOf(view.plan))} beginner={answers?.experience === 'beginner'} onDone={back} />
      </main>
    )
  }

  if (view.kind === 'block') {
    return (
      <main className="log">
        <BlockView store={store} plan={view.plan} today={today} week={weekOf(view.plan)} onDone={back} />
      </main>
    )
  }

  if (view.kind === 'skip') {
    const after = nextPlanDay(view.plan, [{ planDayId: view.day.id }])
    return (
      <main className="log">
        <SkipView
          day={view.day}
          next={after && after.id !== view.day.id ? after : undefined}
          onClose={() => setView({ kind: 'start' })}
          onSkip={async (reason) => {
            await store.skipDay(today, view.day, reason)
            back()
          }}
        />
      </main>
    )
  }

  if (view.kind === 'suggest') {
    return (
      <main className="log">
        <SuggestPlan answers={answers} age={age} build={view.build} onUse={(plan) => setView({ kind: 'plan', plan })} onClose={() => setView({ kind: 'home' })} />
      </main>
    )
  }

  if (view.kind === 'ready') {
    return (
      <main className="log">
        <ReadyPlans answers={answers} age={age} onUse={(plan) => setView({ kind: 'plan', plan })} onClose={() => setView({ kind: 'home' })} />
      </main>
    )
  }

  if (view.kind === 'import') {
    return (
      <main className="log">
        <Suspense fallback={<Skeleton cards={1} lines={1} />}>
          <ImportWorkouts store={store} library={library} onClose={back} />
        </Suspense>
      </main>
    )
  }

  if (view.kind === 'friends' && friends && friendsOn) {
    return (
      <Suspense fallback={<main className="log"><Skeleton cards={1} lines={1} /></main>}>
        <Friends store={friends} onClose={back} />
      </Suspense>
    )
  }

  if (view.kind === 'records') {
    return (
      <main className="log">
        <RecordsView store={store} today={today} onClose={() => setView({ kind: 'home' })} onOpen={(session) => setView({ kind: 'session', session, fromRecords: true })}
          onLogOn={(date) => {
            setOn(date)
            setView({ kind: 'start' })
          }}
        />
      </main>
    )
  }

  if (view.kind === 'session') {
    return (
      <main className="log">
        <SessionView
          store={store}
          session={view.session}
          planned={dayOf(view.session.planDayId)?.exercises ?? []}
          block={blockOf(planOf(view.session.planDayId))}
          weekly={weeklyOf(planOf(view.session.planDayId))}
          library={library}
          past={view.session.performedOn < today}
          next={nextAfter(view.session.planDayId)}
          nextTime={(() => {
            const p = planOf(view.session.planDayId)
            return p?.id && view.session.performedOn === today ? { plan: p, beginner: answers?.experience === 'beginner' } : undefined
          })()}
          onSkipLight={(() => {
            const p = planOf(view.session.planDayId)
            return p?.id && view.session.performedOn === today ? () => skipLight(p) : undefined
          })()}
          onClose={view.fromRecords ? () => setView({ kind: 'records' }) : back}
        />
      </main>
    )
  }

  if (view.kind === 'start') {
    return (
      <main className="log">
        <section className="sheet" aria-label="Start a workout">
          <header className="sheet-head">
            <h2>Start a workout</h2>
            <button className="link" onClick={() => setView({ kind: 'home' })}>Close</button>
          </header>
          <label className="field workout-date">
            Workout date
            <input type="date" min={earliest} max={today} value={on} onChange={(e) => setOn(e.target.value || today)} />
          </label>
          <p className="muted">{on < today ? `This workout is logged on ${shortDate(on)}.` : 'Did it on an earlier day? Pick that date first.'}</p>
          {plans?.map((p) => {
            const next = nextOf(p)
            return (
              <div key={p.id} className="start-plan">
                <h3>{p.name}</h3>
                {next && (
                  // Like template page 11: the next day is a tile with a Start pill.
                  <button className="start-next tile-blue" onClick={() => void start(next)}>
                    <span className="start-next-text">
                      <small aria-hidden="true">Next up</small>
                      <strong>{next.name}</strong>
                      <span className="muted">{next.exercises.length} exercises · next up</span>
                    </span>
                    <span className="start-pill" aria-hidden="true">Start</span>
                  </button>
                )}
                <ol className="plan-days">
                  {p.days.map((d, i) =>
                    d.id === next?.id ? null : (
                      <li key={d.id ?? i}>
                        <button className="day-button" onClick={() => void start(d)}>
                          <span className="plan-day-n" aria-hidden="true">{i + 1}</span>
                          <span className="plan-day-text">
                            <strong>{d.name}</strong>
                            <small>{d.exercises.length} exercises</small>
                          </span>
                          <span className="chev" aria-hidden="true">›</span>
                        </button>
                      </li>
                    ),
                  )}
                </ol>
                {next && (
                  <button className="link" onClick={() => setView({ kind: 'skip', plan: p, day: next })}>
                    Skip {next.name}
                  </button>
                )}
              </div>
            )
          })}
          <button className="add" onClick={() => void start(null)}>Empty workout</button>
        </section>
      </main>
    )
  }

  return (
    <main className="log">
      <h2 className="sr-only">Today’s training</h2>
      {error && <p className="error" role="alert">{error}</p>}
      <SyncNote sync={store.sync} noun={['workout entry', 'workout entries']} />
      {(() => {
        // The Today tile and two number tiles (spec T-284).
        const plan = plans?.[0]
        const next = plan ? nextOf(plan) : undefined
        const done = doneThisWeek(blockWorkouts ?? [], today)
        return (
          <>
            <section className="workout-hero" aria-label="Today">
              <div>
                <span className="tile-k">{next && plan ? `Today · ${plan.name} · ${next.exercises.length} exercises` : 'Today'}</span>
                <strong>{next ? next.name : sessions.length ? 'Nice work today' : 'Today’s training'}</strong>
                <span className="tile-k">{sessions.length ? `${sessions.length} logged today` : 'No workout yet today. Ready when you are.'}</span>
              </div>
              <button className="primary start-workout" aria-label="Start a workout" onClick={() => setView({ kind: 'start' })}>
                Start
              </button>
            </section>
            <div className="workout-tiles">
              <div className="tile tile-cyan" role="status" aria-label="This week">
                <span className="tile-k">This week</span>
                <strong className="tile-big">{plan ? `${done} of ${plan.days.length}` : done}</strong>
                <span className="tile-k">workouts done</span>
              </div>
              {plan ? (
                <div className="tile tile-amber" role="status" aria-label="Plan week">
                  <span className="tile-k">Plan week</span>
                  <strong className="tile-big">{`${weekOf(plan)} of ${plan.hardWeeks ?? 4}`}</strong>
                  <span className="tile-k">{plan.name}</span>
                </div>
              ) : (
                <button className="tile tile-amber" onClick={() => setView({ kind: 'records' })}>
                  <span className="tile-k">Best lifts</span>
                  <strong className="tile-big">See</strong>
                  <span className="tile-k">Records and graphs</span>
                </button>
              )}
            </div>
          </>
        )
      })()}
      <ul className="session-list">
        {sessions.map((s) => (
          <li key={s.id}>
            {s.skipped ? (
              <div className="day-button skipped-day">
                <strong>{s.name}</strong>
                <span className="muted">Skipped{s.skipped.reason ? `: ${s.skipped.reason}` : ''}</span>
                <button className="link" aria-label={`Undo skip of ${s.name}`} onClick={() => void unskip(s)}>Undo skip</button>
              </div>
            ) : (
              <button className="day-button" onClick={() => setView({ kind: 'session', session: s })}>
                <strong>{s.name}</strong>
                <span className="muted">{s.sets.length} sets logged</span>
                {isFinished(readEnd(s.id), s.sets.length) && <span className="done-mark">✓ Done</span>}
              </button>
            )}
          </li>
        ))}
      </ul>
      {plans?.[0] && (() => {
        // Like template page 8: your plan's days as numbered rows, with where you are.
        const p = plans[0]
        const at = Math.max(0, p.days.findIndex((d) => d.id === nextOf(p)?.id))
        const said = (i: number) => (i < at ? 'Done' : i === at ? 'Today' : i === at + 1 ? 'Next' : 'After that')
        return (
          <ol className="plan-days" aria-label={`${p.name} days`}>
            {p.days.map((d, i) => (
              <li key={d.id ?? i}>
                <button onClick={() => void start(d)} aria-label={`Start ${d.name}`}>
                  <span className="plan-day-n" aria-hidden="true">{i + 1}</span>
                  <span className="plan-day-text">
                    <strong>{d.name}</strong>
                    <small>{said(i)}</small>
                  </span>
                  <span className="chev" aria-hidden="true">›</span>
                </button>
              </li>
            ))}
          </ol>
        )
      })()}

      <h2 className="plans-head">{name?.trim() ? `${owner(name)} plans` : 'My plans'}</h2>
      {plans === null && <Skeleton cards={1} lines={1} />}
      {plans?.length === 0 && (
        <p className="muted">No plan yet. Making one takes a minute.</p>
      )}
      <ul className="session-list">
        {plans?.map((p) => {
          const b = blockOf(p)!
          return (
            <li key={p.id} className="plan-card">
              <button className="day-button" onClick={() => setView({ kind: 'plan', plan: p })}>
                <strong>{p.name}</strong>
                <span className="plan-chips" aria-label="Made for you">
                  {trainingChips(p.days.length, answers ?? null).map((c) => (
                    <span key={c}>{c}</span>
                  ))}
                </span>
                <span className="muted">{p.days.map((d) => d.name).join(' · ')}</span>
                <span className="muted">{weekLabel(b.week, b.hardWeeks)}</span>
                {nextOf(p) && <span className="muted">Next: {nextOf(p)!.name}</span>}
                {userId && p.changedBy && p.changedBy !== userId && (
                  <span className="muted">Changed by your coach{p.changedOn ? ` on ${shortDate(p.changedOn)}` : ''}.</span>
                )}
              </button>
              {(() => {
                const short = shortWeekOf(p)
                return (
                  short && (
                    <div className="info" role="group" aria-label={`Light week question for ${p.name}`}>
                      <p>{short.why}</p>
                      <p>Count it as your light week? Week 1 starts again today.</p>
                      <button className="primary" onClick={() => void skipLight(p)}>
                        Yes, start week 1
                      </button>
                      <button className="secondary" onClick={() => keepWeek(p)}>
                        No, keep my week
                      </button>
                    </div>
                  )
                )
              })()}
              {p.id && isDeloadWeek(b.week, b.hardWeeks) && (
                <button className="link" aria-label={`Skip the light week for ${p.name}`} onClick={() => void skipLight(p)}>
                  Skip the light week
                </button>
              )}
              <button className="link" aria-label={`Review week for ${p.name}`} onClick={() => setView({ kind: 'review', plan: p })}>
                Review week
              </button>
              <button className="link" aria-label={`Block for ${p.name}`} onClick={() => setView({ kind: 'block', plan: p })}>
                Block
              </button>
            </li>
          )
        })}
      </ul>
      <h3 className="menu-head">{plans?.length ? 'Add another plan' : 'Get a plan'}</h3>
      <div className="plan-ways">
        <button id="w-ready" aria-labelledby="w-ready-t" aria-describedby="w-ready-d" className="way-tile tile-blue" onClick={() => setView({ kind: 'ready' })}>
          <small>16 plans</small><strong id="w-ready-t">Ready-made plans</strong><span id="w-ready-d">The best fit for you comes first.</span>
        </button>
        <button id="w-suggest" aria-labelledby="w-suggest-t" aria-describedby="w-suggest-d" className="way-tile tile-amber" onClick={() => setView({ kind: 'suggest' })}>
          <small>One minute</small><strong id="w-suggest-t">Suggest a plan</strong><span id="w-suggest-d">Made from your answers.</span>
        </button>
        <button id="w-build" aria-labelledby="w-build-t" aria-describedby="w-build-d" className="way-tile tile-cyan" onClick={() => setView({ kind: 'suggest', build: true })}>
          <small>For the keen</small><strong id="w-build-t">Build my own block</strong><span id="w-build-d">Pick the muscles to grow.</span>
        </button>
      </div>
      <div className="menu-card">
        <MenuRow id="w-new" title="New plan" what="Start empty and add your own." icon={ICONS.plus} onClick={() => setView({ kind: 'plan', plan: { name: '', days: [{ dayIndex: 0, name: '', exercises: [] }] } })} />
        <MenuRow id="w-import" title="Bring in workouts" what="From another app, like Strong or Hevy." icon={ICONS.import} onClick={() => setView({ kind: 'import' })} />
        <MenuRow id="w-records" title="Records and progress" what="Your calendar, best lifts and graphs." icon={ICONS.chart} onClick={() => setView({ kind: 'records' })} />
        {friends && friendsOn && <MenuRow id="w-friends" title="Friends" what="See their workouts." icon={ICONS.people} onClick={() => setView({ kind: 'friends' })} />}
      </div>
    </main>
  )
}
