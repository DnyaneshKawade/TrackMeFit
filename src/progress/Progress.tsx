import { useCallback, useEffect, useState } from 'react'
import { goalRing } from '../engine/goalRing'
import { Badges } from './Badges'
import { useFeature } from '../features'
import { Challenges } from '../challenges/Challenges'
import type { ChallengeStore } from '../challenges/store'
import { takeShortcut } from '../shortcuts'
import { Patterns } from './Patterns'
import type { SessionSummary } from '../training/types'
import { ImportWeights } from './ImportWeights'
import { sinceYouStarted } from '../engine/story'
import { ConfirmDelete } from '../ui/ConfirmDelete'
import { localDate, shiftDate, type LogStore } from '../log/types'
import { DietStats } from './DietStats'
import { Photos } from './Photos'
import { YourCoach } from '../coach/YourCoach'
import { WeeklyCoach } from '../coach/WeeklyCoach'
import { coachRange } from '../coach/weekCoach'
import type { CoachStore } from '../coach/store'
import type { ChatStore } from '../coach/chat'
import type { CheckInStore } from '../coach/checkIns'
import type { PhotoStore } from './photoStore'
import { steadySwitch, type PaceSwitch } from '../profile/steady'
import { ageOn, type GoalChoice, type ProfileInfo } from '../profile/types'
import { weightJump } from '../engine/weightJump'
import { CountUp } from '../ui/CountUp'
import type { DietTarget, TargetStore, TargetValues } from '../targets/types'
import {
  MEASURE_FIELDS,
  checkDay,
  checkMeasurement,
  checkWeight,
  goalNote,
  measurementChanges,
  weightChart,
  weightSummary,
  type MeasureKey,
  type Measurement,
  type ProgressStore,
  type WeighIn,
} from './types'
import { goalDates, goalWeight } from '../engine/goalWeight'
import '../log/log.css'
import '../training/training.css'
import './progress.css'
import { MonthsPlan } from './MonthsPlan'
import { Skeleton } from '../ui/Skeleton'

const CHART_W = 320
const CHART_H = 140

/** The newest weight, for sizing the months plan (T-232). */
const latestKg = (w: WeighIn[]) => (w.length ? w.reduce((a, b) => (b.date > a.date ? b : a)).kg : null)

/** The goal and when it may be reached (T-154). */
function GoalPace({ weighIns, goalKg, today }: { weighIns: WeighIn[]; goalKg: number; today: string }) {
  const goal = goalWeight(weighIns, goalKg)
  if (!goal) return null
  const dates = goalDates(weighIns, goalKg, today)
  return (
    <section className="goal-pace" aria-label="Your goal">
      <p className="trend-message">{goal.text}</p>
      {dates.from && dates.to && (
        <p>
          At this pace, you may reach it between {shortDate(dates.from)} and {shortDate(dates.to)}.
        </p>
      )}
      <p className="muted">{dates.reason}</p>
    </section>
  )
}

const shortDate = (iso: string) =>
  new Date(iso + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })

export function WeightChartView({ weighIns, goalKg = null }: { weighIns: WeighIn[]; goalKg?: number | null }) {
  const chart = weightChart(weighIns, CHART_W, CHART_H, 90, goalKg)
  if (!chart || chart.scale.length < 2) return null
  return (
    <figure className="weight-chart">
      <svg viewBox={`-4 -4 ${CHART_W + 8} ${CHART_H + 8}`} role="img" aria-label={`Weight from ${shortDate(chart.firstDate)} to ${shortDate(chart.lastDate)}`}>
        <line x1="0" y1={CHART_H} x2={CHART_W} y2={CHART_H} className="axis" />
        {chart.scale.map((p) => (
          <circle key={p.date} cx={p.x} cy={p.y} r="2.5" className="scale-dot" />
        ))}
        {chart.goalY !== null && <line x1="0" y1={chart.goalY} x2={CHART_W} y2={chart.goalY} className="goal-line" />}
        <polyline points={chart.trend.map((p) => `${p.x},${p.y}`).join(' ')} className="trend-line" />
      </svg>
      <figcaption className="muted">
        {shortDate(chart.firstDate)} to {shortDate(chart.lastDate)}, {chart.minKg} to {chart.maxKg} kg. Dots are daily weights; the line is your trend.
        {chart.goalY !== null && ` The dashed line is your goal, ${goalKg} kg.`}
      </figcaption>
    </figure>
  )
}

/** The ring at the top of Progress, like the template (spec T-284). */
export function GoalRingView({ weighIns, goalKg }: { weighIns: WeighIn[]; goalKg: number | null }) {
  const g = goalRing(weighIns, goalKg)
  if (!g) return null
  const R = 44
  const C = 2 * Math.PI * R
  return (
    <section className="goal-ring" aria-label="Weight to goal">
      <div className="goal-ring-dial">
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r={R} className="ring-track" />
          {g.done > 0 && <circle cx="50" cy="50" r={R} className="ring-fill" strokeDasharray={`${C * g.done} ${C}`} transform="rotate(-90 50 50)" />}
        </svg>
        <div>
          <strong>{g.toGoKg ?? g.latestKg}</strong>
          <span>{g.toGoKg === null ? 'kg now' : 'kg to go'}</span>
        </div>
      </div>
      <dl>
        <div><dt>Today</dt><dd>{g.latestKg.toFixed(1)} kg</dd></div>
        <div><dt>Started</dt><dd>{g.startedKg.toFixed(1)} kg</dd></div>
        <div><dt>Goal</dt><dd>{g.goalKg === null ? 'Not set' : `${g.goalKg.toFixed(1)} kg`}</dd></div>
      </dl>
      <p className="sr-only">{g.reason}</p>
    </section>
  )
}

function MeasurementForm({
  today,
  savedOn,
  onSave,
  onDelete,
  onCancel,
}: {
  today: string
  /** What is already saved for a day, to fill the form. */
  savedOn: (day: string) => Measurement | undefined
  onSave: (text: Partial<Record<MeasureKey, string>>, day: string) => Promise<void>
  onDelete: (day: string) => Promise<void>
  onCancel: () => void
}) {
  const fill = (m: Measurement | undefined) => Object.fromEntries(MEASURE_FIELDS.map((f) => [f.key, m?.[f.key] === undefined ? '' : String(m[f.key])]))
  const [day, setDay] = useState(today)
  const [text, setText] = useState<Partial<Record<MeasureKey, string>>>(() => fill(savedOn(today)))
  const [errors, setErrors] = useState<Partial<Record<MeasureKey | 'form' | 'day', string>>>({})
  const [busy, setBusy] = useState(false)

  const save = async (e: React.FormEvent) => {
    e.preventDefault()
    const dayProblem = checkDay(day, today)
    const found = { ...checkMeasurement(text), ...(dayProblem ? { day: dayProblem } : {}) }
    setErrors(found)
    if (Object.keys(found).length) return
    setBusy(true)
    try {
      await onSave(text, day)
    } catch {
      setErrors({ form: 'Couldn’t save. Check your connection and try again.' })
      setBusy(false)
    }
  }

  return (
    <form className="measure-form" onSubmit={save} noValidate aria-label="Measurements">
      <p className="muted">Measure in the morning with a soft tape. Leave out any you don’t track.</p>
      <label className="target-field">
        <span>Day</span>
        <input
          type="date"
          aria-label="Day of the measurements"
          max={today}
          value={day}
          onChange={(e) => {
            setDay(e.target.value)
            setText(fill(savedOn(e.target.value)))
          }}
        />
        {errors.day && <small className="error">{errors.day}</small>}
      </label>
      {MEASURE_FIELDS.map((f) => (
        <label key={f.key} className="target-field">
          <span>{f.label}</span>
          <span className="target-input">
            <input aria-label={`${f.label} (cm)`} inputMode="decimal" value={text[f.key]} onChange={(e) => setText({ ...text, [f.key]: e.target.value })} />
            <span className="muted">cm</span>
          </span>
          {errors[f.key] && <small className="error">{errors[f.key]}</small>}
        </label>
      ))}
      {errors.form && <p className="error">{errors.form}</p>}
      {savedOn(day) && <ConfirmDelete label="Delete this day’s measurements" question="Delete all measurements for this day?" onConfirm={() => onDelete(day)} />}
      <button className="primary" disabled={busy}>
        Save measurements
      </button>
      <button type="button" className="link" onClick={onCancel}>
        Cancel
      </button>
    </form>
  )
}

/** Weigh-ins, the trend and body measurements. */
/** "Not now" on the Steady suggestion hides it on this phone for two weeks. */
const LATER_KEY = 'tmf:steady-later'
const readLater = () => {
  try {
    return localStorage.getItem(LATER_KEY)
  } catch {
    return null
  }
}

function SteadyCard({ suggestion, onSwitch, onLater }: { suggestion: PaceSwitch; onSwitch: () => Promise<void>; onLater: () => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const yes = async () => {
    setBusy(true)
    try {
      await onSwitch()
    } catch {
      setError('Couldn’t switch. Check your connection and try again.')
      setBusy(false)
    }
  }
  return (
    <section className="suggest-card" aria-label="Switch to Steady">
      <h3>Time to switch to Steady?</h3>
      <p>{suggestion.message}</p>
      <p className="muted">Nothing changes unless you switch. You can change your pace or targets again any time.</p>
      <div className="actions">
        <button className="primary" disabled={busy} onClick={() => void yes()}>Switch to Steady</button>
        <button className="link" disabled={busy} onClick={onLater}>Not now</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
    </section>
  )
}

export function Progress({
  store,
  goal,
  profile,
  targets,
  onSwitchPace,
  log,
  photos,
  coach,
  checkIns,
  chat,
  workoutCount,
  workoutSummaries,
  challenges,
  userId,
  today = localDate(),
}: {
  store: ProgressStore
  goal: GoalChoice | null
  /** For the Catch up to Steady suggestion (T-059c). */
  profile?: ProfileInfo | null
  targets?: TargetStore
  /** Saves the new pace, and the lower calorie target when there is one. */
  onSwitchPace?: (rate: number, target: TargetValues | null) => Promise<void>
  /** The food log, for food stats (T-062). */
  log?: LogStore
  /** Progress photos (T-022b). */
  photos?: PhotoStore
  /** Join a coach or stop sharing (T-026a); not shown to coaches. */
  coach?: CoachStore
  /** Weekly check-ins for the coach (T-026e). */
  checkIns?: CheckInStore
  /** Messages with the coach (T-026f). */
  chat?: ChatStore
  /** How many workouts so far, for "Since you started" (T-158). */
  workoutCount?: () => Promise<number>
  /** Workouts in a date range, for patterns (T-192). */
  workoutSummaries?: (from: string, to: string) => Promise<SessionSummary[]>
  /** Joined challenges (T-216). */
  challenges?: ChallengeStore
  /** Keeps earned badges on this phone (T-217). */
  userId?: string
  today?: string
}) {
  const [focusWeight] = useState(() => takeShortcut('weight'))
  const challengesOn = useFeature('challenges')
  const [target, setTarget] = useState<DietTarget | null>(null)
  const [later, setLater] = useState(() => readLater())
  useEffect(() => {
    if (!targets) return
    targets.forDate(today).then(setTarget, () => setTarget(null))
  }, [targets, today])
  const [weighIns, setWeighIns] = useState<WeighIn[] | null>(null)
  const [measurements, setMeasurements] = useState<Measurement[]>([])
  const [weight, setWeight] = useState('')
  /** The day this weight is for; an earlier day fills in a missed weigh-in (T-104). */
  const [day, setDay] = useState(today)
  const [picking, setPicking] = useState(false)
  const [weightError, setWeightError] = useState<string | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [measuring, setMeasuring] = useState(false)
  /** The weight form folds away once today's weight is in (T-221). */
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      const [w, m] = await Promise.all([store.weighIns(), store.measurements()])
      setWeighIns(w)
      setMeasurements(m)
      setLoadError(null)
      const todays = w.find((x) => x.date === today)
      setWeight(todays ? String(todays.kg) : '')
    } catch {
      setWeighIns([])
      setLoadError('Couldn’t load your progress. Check your connection.')
    }
  }, [store, today])

  useEffect(() => {
    void load()
  }, [load])
  const [workouts, setWorkouts] = useState(0)
  useEffect(() => {
    let live = true
    workoutCount?.().then(
      (n) => live && setWorkouts(n),
      () => {},
    )
    return () => {
      live = false
    }
  }, [workoutCount])

  const todayKg = weighIns?.find((x) => x.date === today)?.kg ?? null

  const [coachLinked, setCoachLinked] = useState(false)
  // The weekly coach (T-230): one read each for weight, food and workouts.
  const plannedDays = profile?.trainingDays ?? null
  const coachData = useCallback(async () => {
    const { from, to } = coachRange(today)
    const [w, food, done] = await Promise.all([
      store.weighIns(),
      log?.listRange?.(from, to).catch(() => []) ?? [],
      workoutSummaries?.(from, to).catch(() => []) ?? [],
    ])
    return { weighIns: w, food, workouts: done, goal, plannedDays }
  }, [store, log, workoutSummaries, goal, plannedDays, today])
  const moreCalories = target
    ? async () => {
        const t = target
        const values = { kcal: t.kcal + 150, proteinG: t.proteinG, carbG: t.carbG + 38, fatG: t.fatG, ...(t.trainingDays && { trainingDays: t.trainingDays }) }
        const saved = await targets!.save(values, today, t.source)
        setTarget(saved)
      }
    : undefined

  const saveWeight = async (e: React.FormEvent) => {
    e.preventDefault()
    const problem = checkDay(day, today) ?? checkWeight(weight)
    setWeightError(problem)
    if (problem) return
    setBusy(true)
    try {
      await store.saveWeighIn(day, Number(weight))
      // Back to today after filling in a missed day; the form folds away.
      setDay(today)
      setPicking(false)
      setEditing(false)
      await load()
    } catch {
      setWeightError('Couldn’t save. Check your connection and try again.')
    }
    setBusy(false)
  }

  const remove = async (date: string) => {
    try {
      await store.removeWeighIn(date)
      await load()
    } catch {
      setLoadError('Couldn’t remove that weigh-in. Check your connection.')
    }
  }

  const saveMeasurement = async (text: Partial<Record<MeasureKey, string>>, day: string) => {
    const m: Measurement = { date: day }
    for (const f of MEASURE_FIELDS) if (text[f.key]?.trim()) m[f.key] = Number(text[f.key])
    await store.saveMeasurement(m)
    setMeasuring(false)
    await load()
  }

  const removeMeasurement = async (day: string) => {
    await store.removeMeasurement(day)
    setMeasuring(false)
    await load()
  }

  if (weighIns === null) return <main className="log"><Skeleton /></main>

  const summary = weightSummary(weighIns)
  const note = summary ? goalNote(goal, summary.weekRate) : null
  // A sudden jump today, explained kindly (T-271).
  const jump = weighIns ? weightJump(weighIns, today, profile?.sex ?? null, profile?.birthDate ? ageOn(profile.birthDate, today) : null) : null
  const hasDay = weighIns.some((w) => w.date === day)
  const pickDay = (d: string) => {
    setDay(d)
    setWeightError(null)
    const saved = weighIns.find((w) => w.date === d)
    setWeight(saved ? String(saved.kg) : '')
  }
  const changes = measurementChanges(measurements)
  const recent = [...weighIns].reverse().slice(0, 7)
  const hidden = later !== null && later > shiftDate(today, -14)
  const steady = profile && onSwitchPace && !hidden ? steadySwitch(profile, summary?.trendKg ?? null, target) : null
  const story = sinceYouStarted({
    weighIns,
    waists: measurements.flatMap((m) => (m.waistCm ? [{ date: m.date, cm: m.waistCm }] : [])),
    workouts,
    goal,
    today,
  })

  return (
    <main className="log progress">
      <h2 className="sr-only">Progress</h2>
      {loadError && <p className="error">{loadError}</p>}
      {weighIns && <GoalRingView weighIns={weighIns} goalKg={profile?.targetWeightKg ?? null} />}
      {weighIns && <WeightChartView weighIns={weighIns} goalKg={profile?.targetWeightKg ?? null} />}
      {log && <DietStats log={log} targets={targets} today={today} />}
      {story && (
        <section className="story" aria-label="Since you started">
          <h3>
            Since you started <span>· {story.since}</span>
          </h3>
          <ul>
            {story.lines.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </section>
      )}

      {todayKg !== null && day === today && !picking && !editing ? (
        <section className="weigh-done" aria-label="Today’s weight">
          <p>
            <span className="weigh-done-mark" aria-hidden="true">✓</span> Today: <strong className="weigh-big"><CountUp value={todayKg} format={(n) => n.toFixed(1)} /> kg</strong>
          </p>
          <button type="button" className="link" onClick={() => setEditing(true)}>
            Change
          </button>
          <button type="button" className="link" onClick={() => setPicking(true)}>
            Add an earlier day
          </button>
        </section>
      ) : (
      <form className="weigh-in" onSubmit={saveWeight} noValidate>
        <label className="field">
          <span>{day === today ? 'Today’s weight' : `Weight on ${shortDate(day)}`}</span>
          <span className="weigh-row">
            <input autoFocus={focusWeight} aria-label={day === today ? 'Today’s weight (kg)' : `Weight on ${shortDate(day)} (kg)`} inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} />
            <span className="muted">kg</span>
            <button className="primary" disabled={busy}>
              {hasDay ? 'Update' : 'Save'}
            </button>
          </span>
          {weightError && <small className="error">{weightError}</small>}
        </label>
        {picking ? (
          <label className="field day-pick">
            <span>Day</span>
            <input type="date" aria-label="Day of the weigh-in" max={today} value={day} onChange={(e) => pickDay(e.target.value)} />
          </label>
        ) : (
          <button type="button" className="link missed" onClick={() => setPicking(true)}>
            Missed a day? Add an earlier weight
          </button>
        )}
        <p className="muted">Weigh yourself after waking up and using the toilet, before eating.</p>
      </form>
      )}

      {checkIns && <WeeklyCoach store={checkIns} linked={coachLinked} load={coachData} onMoreCalories={moreCalories} today={today} />}
      {userId && goal && (
        <MonthsPlan userId={userId} goal={goal} weightKg={latestKg(weighIns ?? [])} goalKg={profile?.targetWeightKg ?? null} today={today} />
      )}

      {jump && (
        <section aria-label="Weight jump" className="trend jump-note">
          <h3>{jump.title}</h3>
          {jump.lines.map((l) => (
            <p key={l}>{l}</p>
          ))}
        </section>
      )}
      {summary && (
        <section aria-label="Average weight" className="trend">
          <p className="trend-message">{summary.message}</p>
          {note && <p>{note}</p>}
          <p className="muted">Your weight goes up and down each day with water and salt. The average shows the real change, so go by the average.</p>
        </section>
      )}

      {steady && (
        <SteadyCard
          suggestion={steady}
          onSwitch={() => onSwitchPace!(steady.rate, steady.target)}
          onLater={() => {
            try {
              localStorage.setItem(LATER_KEY, today)
            } catch {
              // Hidden for this visit only.
            }
            setLater(today)
          }}
        />
      )}

      {profile?.targetWeightKg ? <GoalPace weighIns={weighIns} goalKg={profile.targetWeightKg} today={today} /> : null}

      {challenges && challengesOn && <Challenges store={challenges} log={log} weighIns={weighIns} workoutSummaries={workoutSummaries} today={today} />}
      {userId && <Badges userId={userId} weighIns={weighIns} goal={goal === 'lose' || goal === 'gain' ? goal : null} log={log} workoutCount={workoutCount} challenges={challenges && challengesOn ? challenges : undefined} today={today} />}

      {recent.length > 0 && (
        <section aria-label="Recent weigh-ins">
          <h3>Recent weigh-ins</h3>
          <ul className="weigh-list">
            {recent.map((w) => (
              <li key={w.date}>
                <span>{shortDate(w.date)}</span>
                <strong>{w.kg} kg</strong>
                <ConfirmDelete label="Remove" ariaLabel={`Remove ${shortDate(w.date)}`} question={`Delete the ${shortDate(w.date)} weigh-in?`} onConfirm={() => remove(w.date)} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {weighIns && <ImportWeights store={store} have={weighIns} today={today} onDone={load} />}

      <Patterns log={log} workouts={workoutSummaries} today={today} />

      <section aria-label="Measurements" className="measurements">
        <header className="sheet-head">
          <h3>Measurements</h3>
          {!measuring && (
            <button className="link" onClick={() => setMeasuring(true)}>
              {measurements.some((m) => m.date === today) ? 'Edit today’s' : 'Add'}
            </button>
          )}
        </header>
        {measuring ? (
          <MeasurementForm today={today} savedOn={(d) => measurements.find((m) => m.date === d)} onSave={saveMeasurement} onDelete={removeMeasurement} onCancel={() => setMeasuring(false)} />
        ) : changes.length ? (
          <ul className="weigh-list measure-list">
            {changes.map((c) => (
              <li key={c.key}>
                <span>{c.label}</span>
                <strong>{c.latest} cm</strong>
                <span className="muted">
                  {c.change === null
                    ? shortDate(c.latestDate)
                    : c.change === 0
                      ? `same since ${shortDate(c.firstDate)}`
                      : `${c.change < 0 ? 'down' : 'up'} ${Math.abs(c.change)} cm since ${shortDate(c.firstDate)}`}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">Waist size shows fat loss even when the scale is slow. Measure every two weeks.</p>
        )}
      </section>

      {photos && <Photos store={photos} today={today} />}

      {coach && <YourCoach store={coach} chat={chat} onLinked={setCoachLinked} />}
    </main>
  )
}
