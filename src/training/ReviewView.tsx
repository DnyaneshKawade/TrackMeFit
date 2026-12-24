import { useContext, useEffect, useRef, useState } from 'react'
import { RestWeekContext } from './restWeek'
import { shiftDate } from '../log/types'
import { learnLandmarks, muscleWeeks } from '../engine/learnedLandmarks'
import { LANDMARKS, type Landmarks, type Muscle } from '../engine/training'
import type { ExerciseInfo } from '../engine/volumeHistory'
import { exerciseById, MUSCLE_NAMES } from './exercises'
import { reviewWeek, type Feedback, type WeekReview } from './progression'
import { toRuleEvents } from './ruleEvents'
import type { PastSession, Plan, WorkoutStore } from './types'
import { Skeleton } from '../ui/Skeleton'

/** How far back the person's own set numbers are learned from (T-046b). */
const LEARN_DAYS = 182

const info: ExerciseInfo = (id) => {
  const e = exerciseById.get(id)
  return e ? { primary: e.primary, secondary: e.secondary, load: !e.assisted } : null
}

type ReviewData = { histories: Record<string, PastSession[]>; feedback: Feedback[]; learned: Map<Muscle, { landmarks: Landmarks; reasons: string[] }> }

/** What a review reads: recent history per exercise, the last 7 days of
 * answers and six months of workouts for the person's own set numbers. */
function useReviewData(store: WorkoutStore, plan: Plan, today: string) {
  const [data, setData] = useState<ReviewData | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let live = true
    const ids = [...new Set(plan.days.flatMap((d) => d.exercises.map((e) => e.exerciseId)))]
    // Answers from the last 7 days, so a review on any day covers a full week.
    // Six months in one read, for the person's own set numbers. Without it, the usual numbers apply.
    const past = store.sessionsBetween(shiftDate(today, -LEARN_DAYS), today).catch(() => [] as PastSession[])
    const muscles = [...new Set(ids.map((id) => exerciseById.get(id)?.primary).filter((m): m is Muscle => !!m))]
    Promise.all([Promise.all(ids.map((id) => store.history(id, shiftDate(today, 1), 3))), store.feedbackSince(shiftDate(today, -6)), past]).then(
      ([hs, feedback, sessions]) => {
        if (!live) return
        const oldestFirst = [...sessions].reverse()
        const learned = new Map(muscles.map((m) => [m, learnLandmarks(MUSCLE_NAMES[m].toLowerCase(), muscleWeeks(oldestFirst, m, info), LANDMARKS[m])] as const))
        setData({ histories: Object.fromEntries(ids.map((id, i) => [id, hs[i]])), feedback, learned })
      },
      () => live && setError('Couldn’t load your training. Check your connection.'),
    )
    return () => {
      live = false
    }
  }, [store, plan, today])
  return { data, error, setError }
}

/** Suggested changes for next week. Nothing changes until the person taps Apply. */
export function ReviewView({
  store,
  plan,
  today,
  week,
  skips,
  beginner,
  onDone,
}: {
  store: WorkoutStore
  plan: Plan
  today: string
  week: number
  /** Workouts skipped this week, as a sentence (T-110). */
  skips?: string | null
  /** Beginners add one set at most (T-082g). */
  beginner?: boolean
  onDone: () => void
}) {
  const hardWeeks = plan.hardWeeks ?? 4
  const started = plan.blockStartedOn ?? today
  const [runDown, setRunDown] = useState(false)
  const { data, error, setError } = useReviewData(store, plan, today)

  const landmarks = data ? Object.fromEntries([...data.learned].map(([m, l]) => [m, l.landmarks])) : undefined
  const review: WeekReview | null = data ? reviewWeek({ plan, week, hardWeeks, histories: data.histories, feedback: data.feedback, runDown, beginner, landmarks, setsAfterWorkout: true }) : null
  const changes = review ? review.muscles.filter((m) => m.nextSets !== m.sets || m.swaps.some((s) => s.to)) : []

  const act = async (fn: () => Promise<unknown>) => {
    try {
      await fn()
      onDone()
    } catch {
      setError('Couldn’t save. Check your connection and try again.')
    }
  }

  return (
    <section className="sheet review" aria-label="Week review">
      <header className="sheet-head">
        <h2>{plan.name}: week review</h2>
        <button className="link" onClick={onDone}>Close</button>
      </header>
      {error && <p className="error" role="alert">{error}</p>}
      {week < 1 && (
        <p>This is your light week (in gyms it is called a deload). The new block starts on {started}. Check your week again after a week of training.</p>
      )}
      {week >= 1 && !review && !error && <Skeleton cards={1} lines={1} />}
      {week >= 1 && review && (
        <>
          <p>{review.why}</p>
          {skips && <p className="muted">{skips}</p>}
          <label className="pain">
            <input type="checkbox" checked={runDown} onChange={(e) => setRunDown(e.target.checked)} /> I feel tired overall (poor sleep, low energy, joint pain)
          </label>
          {review.deload ? (
            <>
              <p>
                For one week, do half your sets at your week-1 weights. Stop while you could still do 4 more reps. Then start a new block.
              </p>
              <button className="primary" onClick={() => act(() => store.startBlock(plan.id!, shiftDate(today, 7)))}>
                Light week now, new block next week
              </button>
            </>
          ) : (
            <>
              <ul className="review-list">
                {review.muscles.map((m) => (
                  <li key={m.muscle}>
                    <strong>
                      {MUSCLE_NAMES[m.muscle]}: {m.sets === m.nextSets ? `${m.sets} sets` : `${m.sets} → ${m.nextSets} sets`}
                    </strong>
                    <span className="muted">{m.why}</span>
                    {m.swaps.map((s) => (
                      <span key={s.from} className="muted">{s.why}</span>
                    ))}
                    {m.decision?.swapExercise && !m.swaps.length && <span className="muted">Try a different exercise for this muscle.</span>}
                    {data?.learned.get(m.muscle)?.reasons.map((r) => (
                      <span key={r} className="muted">{r}</span>
                    ))}
                  </li>
                ))}
              </ul>
              {changes.length > 0 ? (
                <button className="primary" onClick={() => act(() => store.savePlan(review.proposed))}>
                  Apply these changes
                </button>
              ) : (
                <p className="muted">All good! Your plan stays the same this week.</p>
              )}
            </>
          )}
        </>
      )}
    </section>
  )
}

/** Set changes right after a workout, for the muscles it trained (T-177, as
 * in RP). Nothing changes until the person taps Apply. */
export function NextTimeView({
  store,
  plan,
  today,
  trained,
  beginner,
  sessionId,
  onDone,
}: {
  store: WorkoutStore
  plan: Plan
  today: string
  trained: Muscle[]
  beginner?: boolean
  /** The workout just done, for saving which rules decided (T-178). */
  sessionId: string
  onDone: () => void
}) {
  const { data, error, setError } = useReviewData(store, plan, today)
  const holdSets = useContext(RestWeekContext)
  const landmarks = data ? Object.fromEntries([...data.learned].map(([m, l]) => [m, l.landmarks])) : undefined
  const review = data
    ? reviewWeek({ plan, week: 1, hardWeeks: plan.hardWeeks ?? 4, histories: data.histories, feedback: data.feedback, runDown: false, beginner, landmarks, after: new Set(trained), holdSets })
    : null
  const changes = review ? review.muscles.filter((m) => m.nextSets !== m.sets || m.swaps.some((s) => s.to)) : []
  // Called once only: onDone may be a new function on every render.
  const closed = useRef(false)
  // Which rule decided for each muscle, saved once to check the rules later (T-178).
  const finish = (applied: boolean) => {
    if (review && !closed.current) void store.saveRuleEvents?.(sessionId, toRuleEvents(review.muscles, applied)).catch(() => undefined)
    closed.current = true
    onDone()
  }
  // Nothing to change: no extra screen after the workout.
  const nothing = !!review && changes.length === 0
  useEffect(() => {
    if (nothing && !closed.current) finish(true)
  }, [nothing]) // eslint-disable-line react-hooks/exhaustive-deps

  const apply = async () => {
    try {
      await store.savePlan(review!.proposed)
      finish(true)
    } catch {
      setError('Couldn’t save. Check your connection and try again.')
    }
  }

  return (
    <section className="sheet review" aria-label="Changes for next time">
      <header className="sheet-head">
        <h2>Changes for next time</h2>
        <button className="link" onClick={() => finish(false)}>Close</button>
      </header>
      {error && <p className="error" role="alert">{error}</p>}
      {!review && !error && <Skeleton cards={1} lines={1} />}
      {review && !nothing && (
        <>
          <ul className="review-list">
            {review.muscles.map((m) => (
              <li key={m.muscle}>
                <strong>
                  {MUSCLE_NAMES[m.muscle]}: {m.sets === m.nextSets ? `${m.sets} sets a week` : `${m.sets} → ${m.nextSets} sets a week`}
                </strong>
                <span className="muted">{m.why}</span>
                {m.swaps.map((s) => (
                  <span key={s.from} className="muted">{s.why}</span>
                ))}
              </li>
            ))}
          </ul>
          <button className="primary" onClick={() => void apply()}>Apply these changes</button>
          <button className="link" onClick={() => finish(false)}>Keep my plan as it is</button>
        </>
      )}
    </section>
  )
}
