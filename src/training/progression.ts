// Weekly review of a plan: how each muscle is doing, the training engine's
// set change for next week, and whether it is time to deload. Pure functions;
// every decision carries the engine's plain-language reason. Nothing changes
// in the plan until the person accepts the review.

import {
  lightWeek,
  estimatedOneRepMax,
  fractionalVolume,
  LANDMARKS,
  MAX_SETS_PER_SESSION,
  nextWeekSets,
  shouldDeload,
  type Landmarks,
  type LightWeek,
  type Muscle,
  type Performance,
  type SetDecision,
} from '../engine/training'
import { startOf } from '../engine/myo'
import type { ExerciseBlock } from '../engine/freshExercises'
import { exerciseById, MUSCLE_NAMES, similarExercise } from './exercises'
import type { PastSession, Plan, PlanDay, SetLog } from './types'
import type { Feedback } from './feedback'

export { latestFeedback, type Feedback, type FeedbackRow } from './feedback'

const DAY_MS = 24 * 60 * 60 * 1000
const toDay = (d: string) => {
  const [y, m, day] = d.split('-').map(Number)
  return Date.UTC(y, m - 1, day) / DAY_MS
}

/** Week of the training block, starting at 1. Zero or less means the block
 * hasn't started yet: the person is in the deload week before it. */
export function blockWeek(blockStartedOn: string, today: string): number {
  return Math.floor((toDay(today) - toDay(blockStartedOn)) / 7) + 1
}

/** Week of the block from workouts done, not days passed (T-107, as in RP):
 * a missed day waits instead of moving the person on. Each full set of plan
 * days done is one week. A start date still ahead is the light week before
 * the block (week 0). */
export function blockWeekByWorkouts(b: { startedOn: string; today: string; done: number; daysPerWeek: number; startWeek?: number }): number {
  if (b.today < b.startedOn) return blockWeek(b.startedOn, b.today)
  return (b.startWeek ?? 1) + Math.floor(b.done / Math.max(1, b.daysPerWeek))
}

/** A short week the app offers to count as the light week (T-198). */
export interface ShortWeek {
  /** Plan workouts done in the last 7 days. */
  done: number
  /** Workouts the plan has in a week. */
  planned: number
  /** The question the person sees, in plain words. */
  why: string
}

/** Looks at the last 7 days (T-198): a week off, or half the plan's workouts
 * or fewer, may have been rest enough for a light week. The app asks; it never
 * decides. Asked only after a workout earlier in the block, and not in the
 * light week. `dates` are days of plan workouts done, skips left out. */
export function shortWeek(b: { startedOn: string; today: string; dates: string[]; daysPerWeek: number; week: number; hardWeeks: number }): ShortWeek | null {
  if (isDeloadWeek(b.week, b.hardWeeks)) return null
  const from = toDay(b.today) - 7
  if (toDay(b.startedOn) > from) return null
  const inBlock = b.dates.filter((d) => d >= b.startedOn && d < b.today)
  if (!inBlock.some((d) => toDay(d) < from)) return null
  const done = inBlock.filter((d) => toDay(d) >= from).length
  if (done > Math.floor(b.daysPerWeek / 2)) return null
  const why =
    done === 0
      ? 'You had a week off. Rest like that can count as your light week.'
      : `You did ${done} of ${b.daysPerWeek} workouts in the last 7 days. That can count as your light week.`
  return { done, planned: b.daysPerWeek, why }
}

/** Plan workouts done in the current block, from the person's workouts. */
export function workoutsInBlock(plan: Plan, workouts: { performedOn: string; planDayId?: string | null }[], today: string): number {
  const start = plan.blockStartedOn ?? today
  const days = new Set(plan.days.map((d) => d.id))
  return workouts.filter((w) => w.planDayId && days.has(w.planDayId) && w.performedOn >= start && w.performedOn <= today).length
}

/** The plan day to do next: the one after the last plan day done or skipped
 * (T-110). Days run in order and start again after the last one. */
export function nextPlanDay(plan: Plan, workouts: { planDayId?: string | null }[]): PlanDay | undefined {
  const days = [...plan.days].sort((a, b) => a.dayIndex - b.dayIndex)
  // Workouts come newest first, so the first match is the latest.
  const last = workouts.find((w) => w.planDayId && days.some((d) => d.id === w.planDayId))
  const i = last ? days.findIndex((d) => d.id === last.planDayId) : -1
  return days[(i + 1) % days.length]
}

/** "You skipped 2 workouts this week: busy, ill." for the week review (T-110). */
export function skipNote(skips: { skipped?: { reason?: string } }[]): string | null {
  if (!skips.length) return null
  const reasons = skips.map((s) => s.skipped?.reason).filter((r): r is string => !!r)
  const count = skips.length === 1 ? '1 workout' : `${skips.length} workouts`
  return `You skipped ${count} this week${reasons.length ? `: ${reasons.join(', ')}` : ''}.`
}

export const isDeloadWeek = (week: number, hardWeeks: number) => week < 1 || week > hardWeeks

/** The light week lasts one week (T-197). Workouts past it start the next
 * block at week 1, so the light week never stays on. */
export const blockCycleWeek = (week: number, hardWeeks: number) => (week > hardWeeks + 1 ? ((week - 1) % (hardWeeks + 1)) + 1 : week)

/** Hard weeks a block can have before its light week (T-109). */
export const HARD_WEEK_CHOICES = [3, 4, 5, 6, 7] as const

/** Swaps the person picked when starting the next block (T-109): each to a
 * similar exercise not already in the plan. Sets and reps stay the same. */
export function nextBlockSwaps(plan: Plan, ids: string[]): Swap[] {
  const taken = new Set(plan.days.flatMap((d) => d.exercises.map((e) => e.exerciseId)))
  return ids.flatMap((id): Swap[] => {
    const ex = exerciseById.get(id)
    const to = ex && taken.has(id) ? similarExercise(ex, taken) : undefined
    if (!ex || !to) return []
    taken.add(to.id)
    return [{ from: id, to: to.id, why: `Swap ${ex.name} for ${to.name}.` }]
  })
}

/** Each exercise's best at the start and end of a block, from its workouts
 * newest first (T-046a): the best of its first two and of its last two. */
export function blockBests(sessions: PastSession[], ids: string[]): ExerciseBlock[] {
  const byId = new Map<string, number[]>(ids.map((id) => [id, []]))
  for (const s of [...sessions].reverse()) {
    const sets = new Map<string, SetLog[]>()
    for (const x of s.sets) if (byId.has(x.exerciseId)) sets.set(x.exerciseId, [...(sets.get(x.exerciseId) ?? []), x])
    for (const [id, list] of sets) byId.get(id)!.push(bestE1rm(list))
  }
  return ids.map((id) => {
    const bests = byId.get(id)!
    return { id, name: exerciseById.get(id)?.name ?? id, sessions: bests.length, firstBest: Math.max(0, ...bests.slice(0, 2)), lastBest: Math.max(0, ...bests.slice(-2)) }
  })
}

/** "Week 2 of 4" or "Deload week". */
export const weekLabel = (week: number, hardWeeks: number) => (isDeloadWeek(week, hardWeeks) ? 'Light week' : `Week ${week} of ${hardWeeks}`)

/** Best estimated one-rep max in a session's sets. */
const bestE1rm = (sets: SetLog[]) => Math.max(0, ...sets.map(startOf).map((s) => estimatedOneRepMax(s.weightKg, s.reps, s.rir ?? 0)))

/** Up, same or down comparing each session with the one before (newest first),
 * by best estimated one-rep max; changes under 1% count as the same. */
export function performanceTrend(history: PastSession[]): Performance[] {
  const out: Performance[] = []
  for (let i = 0; i + 1 < history.length; i++) {
    const now = bestE1rm(history[i].sets)
    const before = bestE1rm(history[i + 1].sets)
    if (before <= 0) break
    const ratio = now / before
    out.push(ratio > 1.01 ? 'up' : ratio < 0.99 ? 'down' : 'same')
  }
  return out
}

/** A muscle's performance from its main exercises: down if any is down, up if
 * any is up and none down. Also how many sessions in a row it went down. */
export function musclePerformance(trends: Performance[][]): { performance: Performance; downStreak: number } {
  const latest = trends.map((t) => t[0]).filter(Boolean)
  const performance: Performance = latest.includes('down') ? 'down' : latest.includes('up') ? 'up' : 'same'
  const downStreak = Math.max(0, ...trends.map((t) => {
    let n = 0
    while (t[n] === 'down') n++
    return n
  }))
  return { performance, downStreak }
}

/** Weekly sets per muscle in a plan; secondary movers count half. */
export function weeklySets(plan: Plan): Partial<Record<Muscle, number>> {
  return fractionalVolume(
    plan.days.flatMap((d) =>
      d.exercises.flatMap((e) => {
        const ex = exerciseById.get(e.exerciseId)
        return ex ? [{ primary: [ex.primary], secondary: ex.secondary, sets: e.sets }] : []
      }),
    ),
  )
}

/** Adds or removes whole sets on a muscle's main exercises, one at a time:
 * adds go to the exercise with the fewest sets, removals come from the one
 * with the most. Keeps 1-10 sets per exercise and the per-session cap. */
export function applySetChange(plan: Plan, muscle: Muscle, change: number): Plan {
  const next: Plan = { ...plan, days: plan.days.map((d) => ({ ...d, exercises: d.exercises.map((e) => ({ ...e })) })) }
  const slots = next.days.flatMap((d) =>
    d.exercises.filter((e) => exerciseById.get(e.exerciseId)?.primary === muscle).map((e) => ({ day: d, e })),
  )
  const dayLoad = (day: Plan['days'][number]) =>
    day.exercises.filter((e) => exerciseById.get(e.exerciseId)?.primary === muscle).reduce((n, e) => n + e.sets, 0)
  for (let i = 0; i < Math.abs(change); i++) {
    const options = slots
      .filter(({ day, e }) => (change > 0 ? e.sets < 10 && dayLoad(day) < MAX_SETS_PER_SESSION : e.sets > 1))
      .sort((a, b) => (change > 0 ? a.e.sets - b.e.sets : b.e.sets - a.e.sets))
    if (!options.length) break
    options[0].e.sets += change > 0 ? 1 : -1
  }
  return next
}

export interface MuscleReview {
  muscle: Muscle
  sets: number
  nextSets: number
  decision: SetDecision | null
  /** Stronger, the same or weaker than last time, from the logs (T-178). */
  performance: Performance
  why: string
  /** Exercises that hurt and what to do instead (T-108). `to` is set only for a
   * plan exercise with a similar one to move to. */
  swaps: Swap[]
}

export interface Swap {
  from: string
  to?: string
  why: string
}

/** Swap each exercise that hurt for a similar one not already in the plan (T-108). */
export function painSwaps(plan: Plan, hurt: string[]): Swap[] {
  const inPlan = new Set(plan.days.flatMap((d) => d.exercises.map((e) => e.exerciseId)))
  const taken = new Set(inPlan)
  return hurt.map((id): Swap => {
    const ex = exerciseById.get(id)
    const name = ex?.name ?? 'This exercise'
    if (!ex || !inPlan.has(id)) return { from: id, why: `${name} hurt. Try a different exercise next time.` }
    const to = similarExercise(ex, taken)
    if (!to) return { from: id, why: `${name} hurt. Pick a different exercise for it in your plan.` }
    taken.add(to.id)
    return { from: id, to: to.id, why: `${name} hurt, so we swap it for ${to.name}.` }
  })
}

/** Exercises the person didn't feel in the muscle (T-046b): a similar one to
 * try, not already in the plan. Sets don't change; something that hurt
 * already gets its own swap. */
export function notFeltSwaps(plan: Plan, notFelt: string[], muscle: Muscle, skip: ReadonlySet<string> = new Set()): Swap[] {
  const taken = new Set([...plan.days.flatMap((d) => d.exercises.map((e) => e.exerciseId)), ...skip])
  const where = MUSCLE_NAMES[muscle].toLowerCase()
  return notFelt.flatMap((id): Swap[] => {
    const ex = exerciseById.get(id)
    if (!ex || skip.has(id) || !plan.days.some((d) => d.exercises.some((e) => e.exerciseId === id))) return []
    const to = similarExercise(ex, taken)
    if (!to) return [{ from: id, why: `You didn’t feel ${ex.name} in your ${where}. Check your form, or pick another.` }]
    taken.add(to.id)
    return [{ from: id, to: to.id, why: `You didn’t feel ${ex.name} in your ${where}. So try ${to.name}.` }]
  })
}

export const applySwaps = (plan: Plan, swaps: Swap[]): Plan => {
  const to = new Map(swaps.flatMap((s) => (s.to ? [[s.from, s.to] as const] : [])))
  if (!to.size) return plan
  return { ...plan, days: plan.days.map((d) => ({ ...d, exercises: d.exercises.map((e) => ({ ...e, exerciseId: to.get(e.exerciseId) ?? e.exerciseId })) })) }
}

export interface WeekReview {
  week: number
  deload: boolean
  why: string
  muscles: MuscleReview[]
  /** The plan with the suggested set changes applied (unchanged when deloading). */
  proposed: Plan
}

/** Why sets stay the same when sleep was poor (T-231). */
export const HOLD_WHY = 'Your sleep was poor, so sets stay the same this week.'

/** The review for a plan. `histories` holds each exercise's recent sessions,
 * newest first; `feedback` the latest answers per muscle this week. */
export function reviewWeek(input: {
  plan: Plan
  week: number
  hardWeeks: number
  histories: Record<string, PastSession[]>
  feedback: Feedback[]
  runDown: boolean
  /** Beginners add one set at most (T-082g). */
  beginner?: boolean
  /** The person's own set numbers, where learned (T-046b). */
  landmarks?: Partial<Record<Muscle, Landmarks>>
  /** After one workout (T-177): only these muscles, one set more at most, and
   * no light-week check. */
  after?: ReadonlySet<Muscle>
  /** Sets change after each workout instead (T-177): the week review keeps the
   * light week, Keep and swaps, but no longer adds or cuts sets from answers. */
  setsAfterWorkout?: boolean
  /** Sleep was poor for 2 weeks (weekly coach, T-231): no sets are added. */
  holdSets?: boolean
}): WeekReview {
  const volume = weeklySets(input.plan)
  const mainMuscles = [...new Set(input.plan.days.flatMap((d) => d.exercises.map((e) => exerciseById.get(e.exerciseId)?.primary)))].filter(
    (m): m is Muscle => !!m && (!input.after || input.after.has(m)),
  )
  let proposed = input.plan
  const pendingSwaps: Swap[] = []
  let down = 0
  const muscles = mainMuscles.map((muscle): MuscleReview => {
    const sets = volume[muscle] ?? 0
    const exIds = input.plan.days.flatMap((d) => d.exercises).filter((e) => exerciseById.get(e.exerciseId)?.primary === muscle).map((e) => e.exerciseId)
    const perf = musclePerformance([...new Set(exIds)].map((id) => performanceTrend(input.histories[id] ?? [])))
    if (perf.performance === 'down') down++
    const fb = input.feedback.find((f) => f.muscle === muscle)
    const priority = input.plan.priorities?.[muscle] ?? 'grow'
    // A kept muscle comes down to its holding sets even with no answers (T-082h).
    if (!fb && priority !== 'keep') return { muscle, sets, nextSets: sets, decision: null, performance: perf.performance, why: 'No feedback after training yet, so sets stay the same.', swaps: [] }
    if (input.setsAfterWorkout && priority !== 'keep') {
      const hurt = fb?.hurt ?? []
      const swaps = [...painSwaps(input.plan, hurt), ...notFeltSwaps(input.plan, fb?.notFelt ?? [], muscle, new Set([...hurt, ...pendingSwaps.flatMap((s) => (s.to ? [s.from, s.to] : [s.from]))]))]
      pendingSwaps.push(...swaps)
      const why = 'Sets now change after each workout, so they stay here.'
      // Pain with no lift named still points to a different exercise (T-108).
      return { muscle, sets, nextSets: sets, performance: perf.performance, decision: fb?.pain ? { sets, change: 0, recoverySession: false, swapExercise: true, why, rule: 'pain' } : null, why, swaps }
    }
    // One workout moves a muscle by one set at most, like a beginner's week.
    const decision = nextWeekSets(
      sets,
      fb
        ? { ...perf, recovery: fb.recovery ?? null, effort: fb.effort ?? null, pain: fb.pain, pump: fb.pump ?? null, stillSoreTimes: fb.stillSoreTimes, beginner: input.beginner || !!input.after }
        : { ...perf, recovery: null, effort: null, pain: false },
      input.landmarks?.[muscle] ?? LANDMARKS[muscle],
      priority,
    )
    let whole = Math.round(decision.change)
    let why = decision.why
    // Poor sleep: cuts still happen, but no sets are added this week (T-231).
    if (input.holdSets && whole > 0) {
      whole = 0
      why = HOLD_WHY
    }
    if (whole) proposed = applySetChange(proposed, muscle, whole)
    const hurt = fb?.hurt ?? []
    const swaps = [...painSwaps(input.plan, hurt), ...notFeltSwaps(input.plan, fb?.notFelt ?? [], muscle, new Set([...hurt, ...pendingSwaps.flatMap((s) => (s.to ? [s.from, s.to] : [s.from]))]))]
    pendingSwaps.push(...swaps)
    return { muscle, sets, nextSets: sets + whole, decision: why === HOLD_WHY ? { ...decision, change: 0, why } : decision, performance: perf.performance, why, swaps }
  })

  if (input.after) return { week: input.week, deload: false, why: 'Changes for your next workout.', muscles, proposed: applySwaps(proposed, pendingSwaps) }
  const deload = shouldDeload({ week: input.week, plannedHardWeeks: input.hardWeeks, musclesDown: down, musclesTrained: mainMuscles.length, userRunDown: input.runDown })
  if (deload) {
    const why =
      input.week > input.hardWeeks
        ? `You've finished ${input.hardWeeks} hard weeks, so this is a light week.`
        : input.runDown
          ? 'You feel tired, so take a light week now.'
          : 'Half your muscles got weaker at once. Take a light week now.'
    return { week: input.week, deload, why, muscles, proposed: input.plan }
  }
  // Swaps go on last, so set changes still find each muscle's exercises.
  return { week: input.week, deload, why: `Week ${input.week} of ${input.hardWeeks}.`, muscles, proposed: applySwaps(proposed, pendingSwaps) }
}

/** What to do on a planned exercise in a deload week. */
export const deloadAdvice = (sets: number, muscle?: Muscle, light?: LightWeek) =>
  muscle && LIGHT_WEEK_SKIP.has(muscle)
    ? 'Light week: you can skip this one. Rows, pulls and carries work it too.'
    : (light ?? lightWeek({ sets, load: 'week1', beginner: true, lastWeightKg: null })).reason

/** Small muscles a light week can leave out (T-109, as in RP). */
export const LIGHT_WEEK_SKIP: ReadonlySet<Muscle> = new Set(['traps', 'forearms'])
