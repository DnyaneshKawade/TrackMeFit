import { CoachHabits } from './Habits'
import { ClientPayments } from './Payments'
import { ShareResult } from './ResultShare'
import { useEffect, useRef, useState } from 'react'
import type { Flag } from '../engine/attention'
import { shiftDate, type LogStore } from '../log/types'
import { DietStats } from '../progress/DietStats'
import { Photos } from '../progress/Photos'
import { WeightChartView } from '../progress/Progress'
import type { PhotoStore } from '../progress/photoStore'
import { weightSummary, type ProgressStore, type WeighIn } from '../progress/types'
import { TargetsForm } from '../targets/TargetsForm'
import { describeTarget, type DietTarget, type TargetStore, type TargetValues } from '../targets/types'
import type { ExerciseStore } from '../training/exerciseStore'
import { customExercise, customExercises, setCustomExercises, type Exercise, type NewExercise } from '../training/exercises'
import { PlanEditor } from '../training/PlanEditor'
import type { Plan, SessionSummary, WorkoutStore } from '../training/types'
import type { FoodFinder } from '../food/finder'
import type { MealPlanStore } from '../profile/mealPlanStore'
import type { ProfileStore } from '../profile/types'
import { AboutClient } from './AboutClient'
import { Chat } from './Chat'
import { ClientMealPlan } from './ClientMealPlan'
import { quickReplies } from '../engine/coachReplies'
import { WeekReview } from './WeekReview'
import { StartKit } from './StartKit'
import type { ChatStore } from './chat'
import { ClientCheckIns } from './CheckIn'
import type { CheckInStore } from './checkIns'
import type { ClientRow, CoachStore, Shares } from './store'
import { coachOnlyExercises, copyTemplate, joinText, swapExercises } from './templates'
import { Skeleton } from '../ui/Skeleton'

/** A client's data as their coach sees it; row-level security allows the reads and target changes. */
export interface ClientStores {
  log: LogStore
  targets: TargetStore
  progress: ProgressStore
  photos: PhotoStore
  workouts: WorkoutStore
  /** The client's own exercises, read only (T-026d). */
  exercises: ExerciseStore
  /** Weekly check-ins; the coach replies (T-026e). */
  checkIns: CheckInStore
  /** The meal plan the coach can change, and the profile for food rules (T-078). */
  mealPlans?: MealPlanStore
  profile?: ProfileStore
  /** What the client shares beyond the basics (T-096). Without it, everything shows. */
  shares?: () => Promise<Shares>
}

const shortDate = (iso: string) => new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })

/** One client's week for their coach (T-026c): what needs attention, targets
 * the coach can change, the meal plan (T-078), weight, food stats, workouts,
 * plans the coach can change (T-026d) and photos. */
export function ClientView({
  client,
  flags,
  stores,
  coachId,
  today,
  chat,
  programs = [],
  loadFoods,
  onBack,
  coachStore,
  nextCheckIn,
}: {
  /** The next client with a check-in waiting, for the review queue (T-293). */
  nextCheckIn?: { name: string; go: () => void }
  /** For the client's habits (T-289). */
  coachStore?: CoachStore
  client: ClientRow
  flags: Flag[]
  stores: ClientStores
  coachId: string
  today: string
  /** Messages with the client (T-026f). */
  chat?: ChatStore
  /** The coach's program templates, to add to this client (T-026g). */
  programs?: Plan[]
  /** Food search, to add foods to the meal plan (T-078). */
  loadFoods?: () => Promise<FoodFinder>
  onBack: () => void
}) {
  const [target, setTarget] = useState<DietTarget | null | undefined>(undefined)
  const [editing, setEditing] = useState(false)
  const [weighIns, setWeighIns] = useState<WeighIn[] | null>(null)
  const [workouts, setWorkouts] = useState<SessionSummary[] | null>(null)
  const [plans, setPlans] = useState<Plan[] | null>(null)
  const [plan, setPlan] = useState<Plan | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [starting, setStarting] = useState(false)
  const [programId, setProgramId] = useState('')
  const [week, setWeek] = useState(1)
  const [added, setAdded] = useState<string | null>(null)
  // The client's own exercise ids. The coach's own are copied into the client's list when used (T-080).
  const [clientOwn, setClientOwn] = useState<Set<string>>(new Set())
  const coachOwn = useRef<Exercise[]>([])
  const [shares, setShares] = useState<Shares | null>(null)

  useEffect(() => {
    const failed = () => setError('Couldn’t load all of this client’s data. Check your connection.')
    stores.targets.forDate(today).then(setTarget, () => (setTarget(null), failed()))
    stores.progress.weighIns().then(setWeighIns, () => (setWeighIns([]), failed()))
    stores.workouts.summaries(shiftDate(today, -27), today).then(setWorkouts, () => (setWorkouts([]), failed()))
    stores.workouts.plans().then(setPlans, () => (setPlans([]), failed()))
    // If this fails, nothing private shows; the database hides it anyway.
    if (stores.shares) stores.shares().then(setShares, () => setShares({ photos: false, health: false }))
    else setShares({ photos: true, health: true })
  }, [stores, today])

  // The client's own exercises are known while this page is open, so plans
  // show their names and the coach can pick them. The coach's own come back after.
  useEffect(() => {
    const own = customExercises()
    coachOwn.current = own
    let live = true
    stores.exercises.custom().then(
      (list) => {
        if (!live) return
        setCustomExercises(list.map((x) => customExercise(x.id, x)))
        setClientOwn(new Set(list.map((x) => x.id)))
      },
      () => undefined,
    )
    return () => {
      live = false
      setCustomExercises(own)
    }
  }, [stores])

  const savePlan = async (p: Plan) => {
    await stores.workouts.savePlan(p)
    setPlans(await stores.workouts.plans())
    setPlan(null)
  }

  const program = programs.find((p) => p.id === programId) ?? programs[0]

  // A new exercise made while editing the plan goes in the client's own list (T-080).
  const createExercise = async (e: NewExercise): Promise<Exercise> => {
    const row = await stores.exercises.addCustom(e)
    const saved = customExercise(row.id, row)
    setCustomExercises([saved, ...customExercises()])
    setClientOwn((s) => new Set([...s, saved.id]))
    return saved
  }

  // The coach's own exercises in a template are copied to the client's list,
  // or matched to one of the client's with the same name (T-080).
  const copyForClient = async (template: Plan): Promise<{ plan: Plan; copied: number }> => {
    const needed = coachOnlyExercises(template, (id) => clientOwn.has(id))
    const coachById = new Map(coachOwn.current.map((x) => [x.id, x]))
    const clientByName = new Map(customExercises().map((x) => [x.name.trim().toLowerCase(), x.id]))
    const to = new Map<string, string>()
    const make: { from: string; e: NewExercise }[] = []
    for (const id of needed) {
      const x = coachById.get(id)
      if (!x) continue
      const same = clientByName.get(x.name.trim().toLowerCase())
      if (same) to.set(id, same)
      else make.push({ from: id, e: { name: x.name, primary: x.primary, equipment: x.equipment, isolation: x.isolation } })
    }
    if (make.length) {
      const rows = stores.exercises.addCustomMany ? await stores.exercises.addCustomMany(make.map((m) => m.e)) : await Promise.all(make.map((m) => stores.exercises.addCustom(m.e)))
      const saved = rows.map((row) => customExercise(row.id, row))
      setCustomExercises([...saved, ...customExercises()])
      setClientOwn((s) => new Set([...s, ...saved.map((x) => x.id)]))
      make.forEach((m, i) => to.set(m.from, saved[i].id))
    }
    return { plan: swapExercises(template, to), copied: make.length }
  }

  const addProgram = async () => {
    if (!program) return
    try {
      const { plan: swapped, copied } = await copyForClient(program)
      const { plan: copy, dropped } = copyTemplate(swapped, (id) => clientOwn.has(id) || customExercises().some((x) => x.id === id))
      if (!copy.days.length) return setError('This template has no exercises yet.')
      const saved = await stores.workouts.savePlan(copy)
      await stores.workouts.startBlock(saved.id!, today, week)
      setPlans(await stores.workouts.plans())
      setStarting(false)
      setWeek(1)
      setError(null)
      setAdded(
        `Added ${copy.name}. ${joinText(first, week, copy.hardWeeks ?? 4)}` +
          (copied ? ` ${copied === 1 ? '1 of your own exercises was' : `${copied} of your own exercises were`} added to ${first}’s list.` : '') +
          (dropped ? ` ${dropped === 1 ? '1 exercise was' : `${dropped} exercises were`} left out, because it couldn’t be found.` : ''),
      )
    } catch {
      setError('Couldn’t add the program. Check your connection.')
    }
  }

  const saveTargets = async (v: TargetValues) => {
    setTarget(await stores.targets.save(v, today, 'manual'))
    setEditing(false)
  }

  const summary = weighIns ? weightSummary(weighIns) : null
  const first = client.name.split(' ')[0]

  if (plan) {
    return (
      <main className="log client-view">
        <PlanEditor initial={plan} onSave={savePlan} onClose={() => setPlan(null)} createFor={{ name: first, add: createExercise }} />
      </main>
    )
  }

  return (
    <main className="log progress clients client-view">
      <button className="link back" onClick={onBack}>All clients</button>
      <h2>{client.name}</h2>
      {error && <p className="error" role="alert">{error}</p>}
      <WeekReview client={client} />
      {coachStore && <CoachHabits store={coachStore} linkId={client.linkId} today={today} />}
      {coachStore && <ClientPayments store={coachStore} linkId={client.linkId} today={today} />}
      {coachStore && <ShareResult store={coachStore} linkId={client.linkId} first={first} weighIns={weighIns} workouts={workouts?.length ?? 0} />}
      {flags.length ? (
        <ul className="flags" aria-label="Needs attention">
          {flags.map((f) => (
            <li key={f.reason}>{f.reason}</li>
          ))}
        </ul>
      ) : (
        <p className="muted">On track this week.</p>
      )}

      {chat && <Chat store={chat} linkId={client.linkId} name={first} suggestions={quickReplies(flags, first)} />}

      {stores.profile && shares && (
        <AboutClient
          profile={stores.profile}
          weightKg={weighIns?.length ? weighIns.reduce((a, b) => (b.date > a.date ? b : a)).kg : null}
          first={first}
          today={today}
          healthShared={shares.health}
        />
      )}

      {stores.profile && shares && target === null && plans?.length === 0 && weighIns && (
        <StartKit
          profile={stores.profile}
          weightKg={weighIns.length ? weighIns.reduce((a, b) => (b.date > a.date ? b : a)).kg : null}
          first={first}
          today={today}
          healthShared={shares.health}
          onStart={async (t, p) => {
            if (p) {
              const saved = await stores.workouts.savePlan(p)
              await stores.workouts.startBlock(saved.id!, today, 1)
            }
            if (t) setTarget(await stores.targets.save(t, today, 'manual'))
            setPlans(await stores.workouts.plans())
            setAdded(`${first}’s starting plan is set. ${first} sees it today.`)
          }}
        />
      )}

      <ClientCheckIns
        store={stores.checkIns}
        weighIns={weighIns}
        first={first}
        draftFor={
          target !== undefined && weighIns
            ? {
                client,
                target,
                latestKg: weighIns.length ? weighIns.reduce((a, b) => (b.date > a.date ? b : a)).kg : null,
                onApply: async (v) => setTarget(await stores.targets.save({ ...v, trainingDays: target?.trainingDays }, today, 'manual')),
                next: nextCheckIn,
              }
            : undefined
        }
      />

      <section aria-label="Targets">
        {editing ? (
          <TargetsForm initial={target ?? null} onSave={saveTargets} onCancel={() => setEditing(false)} />
        ) : (
          <>
            <header className="sheet-head">
              <h3>Daily targets</h3>
              <button className="link" onClick={() => setEditing(true)}>{target ? 'Change targets' : 'Set targets'}</button>
            </header>
            {target === undefined ? (
              <Skeleton cards={1} lines={1} />
            ) : target ? (
              <p>
                {describeTarget(target)}
                <br />
                <span className="muted">
                  {target.setBy === coachId ? 'Set by you' : `Set by ${first}`} from {shortDate(target.startsOn)}.
                </span>
              </p>
            ) : (
              <p className="muted">No targets set yet.</p>
            )}
            <p className="muted">New targets start today. {first} sees them in the food log.</p>
          </>
        )}
      </section>

      {stores.mealPlans && stores.profile && target !== undefined && (
        <ClientMealPlan
          mealPlans={stores.mealPlans}
          profile={stores.profile}
          progress={stores.progress}
          target={target}
          coachId={coachId}
          first={first}
          loadFoods={loadFoods}
        />
      )}

      <section aria-label="Weight">
        <h3>Weight</h3>
        {weighIns === null ? (
          <Skeleton cards={1} lines={1} />
        ) : summary ? (
          <>
            <p>{summary.message}</p>
            <WeightChartView weighIns={weighIns} />
          </>
        ) : (
          <p className="muted">No weigh-ins yet.</p>
        )}
      </section>

      <DietStats log={stores.log} targets={stores.targets} today={today} who={first} />

      <section aria-label="Workouts">
        <h3>Workouts in the last 4 weeks</h3>
        {workouts === null ? (
          <Skeleton cards={1} lines={1} />
        ) : workouts.length ? (
          <ul className="weigh-list">
            {workouts.map((w) => (
              <li key={w.id}>
                <span>{shortDate(w.performedOn)}</span>
                <strong>{w.name}</strong>
                <span className="muted">
                  {w.skipped ? `Skipped${w.skipped.reason ? `: ${w.skipped.reason}` : ''}` : w.exerciseIds.length === 1 ? '1 exercise' : `${w.exerciseIds.length} exercises`}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">No workouts logged in the last 4 weeks.</p>
        )}
      </section>

      <section aria-label="Workout plans">
        <h3>Workout plans</h3>
        {plans === null ? (
          <Skeleton cards={1} lines={1} />
        ) : plans.length ? (
          <ul className="session-list">
            {plans.map((p) => (
              <li key={p.id} className="plan-card">
                <div>
                  <strong>{p.name}</strong>
                  <br />
                  <span className="muted">{p.days.map((d) => d.name).join(' · ')}</span>
                  {p.changedBy && (
                    <>
                      <br />
                      <span className="muted">
                        {p.changedBy === coachId ? 'Changed by you' : `Changed by ${first}`}
                        {p.changedOn ? ` on ${shortDate(p.changedOn)}` : ''}.
                      </span>
                    </>
                  )}
                </div>
                <button className="link" aria-label={`Edit ${p.name}`} onClick={() => setPlan(p)}>Edit</button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">No plan yet.</p>
        )}
        <button className="add" onClick={() => setPlan({ name: '', days: [{ dayIndex: 0, name: '', exercises: [] }] })}>+ New plan</button>
        {programs.length > 0 &&
          (starting && program ? (
            <div className="start-program">
              <label className="field">
                <span>Program</span>
                <select value={program.id} onChange={(e) => (setProgramId(e.target.value), setWeek(1))}>
                  {programs.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Start at week</span>
                <select value={week} onChange={(e) => setWeek(Number(e.target.value))}>
                  {Array.from({ length: program.hardWeeks ?? 4 }, (_, i) => (
                    <option key={i + 1} value={i + 1}>{i + 1}</option>
                  ))}
                </select>
              </label>
              <p className="muted">{joinText(first, week, program.hardWeeks ?? 4)}</p>
              <div className="actions">
                <button className="primary" onClick={() => void addProgram()}>Add to {first}’s plans</button>
                <button className="link" onClick={() => setStarting(false)}>Cancel</button>
              </div>
            </div>
          ) : (
            <button className="add" onClick={() => (setStarting(true), setAdded(null))}>+ Start a program</button>
          ))}
        {added && <p className="muted" role="status">{added}</p>}
      </section>

      {shares?.photos ? (
        <Photos store={stores.photos} today={today} readOnly />
      ) : (
        shares && (
          <section aria-label="Progress photos" className="photos">
            <h3>Progress photos</h3>
            <p className="muted">Not shared. {first} can share photos from their Progress page.</p>
          </section>
        )
      )}
    </main>
  )
}
