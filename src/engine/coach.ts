// The weekly coach (spec T-230): reads the week as a good human coach would,
// all together, and picks ONE main change with a reason. Inputs are the
// weekly check answers, the weight average, food logged and workouts done.
// Order of care: safety first, then following the plan, then rest and
// recovery, then training days. Calorie steps stay with the diet engine,
// which reads the same signals (see `signals`). Pure functions, no I/O.

import type { EvidenceId } from './evidence'

export type Score = 1 | 2 | 3 | 4 | 5

/** One week's check answers. 1 is poor, 5 is great. Hunger is "feeling
 * full": 1 means hungry a lot. Older check-ins have no hunger. */
export interface WeekScores {
  energy: Score
  sleep: Score
  mood: Score
  diet: Score
  training: Score
  hunger: Score | null
}

export type CoachGoal = 'lose' | 'maintain' | 'gain' | 'recomp' | null

export interface CoachInput {
  /** This week's answers first, then earlier weeks, newest first. */
  checks: WeekScores[]
  goal: CoachGoal
  /** Weight change a week as a share of body weight, from the average
   * weight (-0.01 is 1% down a week). Null without enough weigh-ins. */
  ratePerWeek: number | null
  /** Days with food logged in the last 7. */
  foodDays: number
  /** Workouts done in the last 7 days. */
  workouts: number
  /** Training days a week the person planned, or null. */
  plannedDays: number | null
}

export type CoachKind = 'slow-down' | 'follow-plan' | 'diet-break' | 'rest' | 'fewer-days' | 'keep-going'

export interface CoachAdvice {
  kind: CoachKind
  title: string
  reason: string
  /** One small habit for the week, from the weakest answer. */
  habit: string
  evidence: EvidenceId
  /** The diet engine keeps calories the same instead of stepping down. */
  holdCalories: boolean
}

/** Losing faster than this share of weight a week is too fast. */
export const FAST_LOSS = 0.01
/** Days of food logged out of 7 that count as following the plan. */
export const LOGGED_DAYS = 4
const LOW = 2

const low = (s: Score | null | undefined) => s != null && s <= LOW
/** True when this week and the week before were both low. */
const twoWeeks = (checks: WeekScores[], pick: (w: WeekScores) => Score | null) => checks.length >= 2 && low(pick(checks[0])) && low(pick(checks[1]))

/** Signals the diet engine also reads, so the Food tab and the coach agree.
 * offPlan: food not logged on most days, or the plan was hard 2 weeks running.
 * worn: hungry and tired 2 weeks running. poorSleep: 2 weeks of poor sleep. */
export interface Signals {
  offPlan: boolean
  worn: boolean
  poorSleep: boolean
}

export function signals(checks: WeekScores[], foodDays: number): Signals {
  return {
    offPlan: foodDays < LOGGED_DAYS || twoWeeks(checks, (w) => w.diet),
    worn: twoWeeks(checks, (w) => w.hunger) && twoWeeks(checks, (w) => w.energy),
    poorSleep: twoWeeks(checks, (w) => w.sleep),
  }
}

const HABITS: Record<keyof WeekScores, string> = {
  sleep: 'Go to bed 30 minutes earlier on 5 nights.',
  hunger: 'Add dal, paneer, eggs or curd to each meal.',
  diet: 'Log each meal right after you eat it.',
  energy: 'Walk for 10 minutes after lunch each day.',
  mood: 'Do one small thing you enjoy each day.',
  training: 'Pack your gym bag the night before.',
}

/** The habit for the weakest answer this week; ties go to sleep first,
 * since poor sleep makes the rest harder. */
export function habitFor(w: WeekScores | undefined): string {
  if (!w) return HABITS.diet
  const order: (keyof WeekScores)[] = ['sleep', 'hunger', 'diet', 'energy', 'training', 'mood']
  let best = order[0]
  for (const k of order) if ((w[k] ?? 5) < (w[best] ?? 5)) best = k
  return HABITS[best]
}

const pct = (share: number) => `${Math.round(Math.abs(share) * 1000) / 10}%`

/** The one main change for this week, or "keep going". Null without a
 * check for this week. */
export function coachWeek(i: CoachInput): CoachAdvice | null {
  const week = i.checks[0]
  if (!week) return null
  const s = signals(i.checks, i.foodDays)
  const habit = habitFor(week)
  const losing = i.goal === 'lose' || i.goal === 'recomp'

  if (losing && i.ratePerWeek !== null && i.ratePerWeek < -FAST_LOSS)
    return {
      kind: 'slow-down',
      title: 'Slow down a little',
      reason: `You lost about ${pct(i.ratePerWeek)} of your weight this week. That is fast. Eat about 150 more calories a day. Feeling unwell? Talk to a doctor.`,
      habit,
      evidence: 'loss-pace',
      holdCalories: true,
    }
  if (s.offPlan)
    return {
      kind: 'follow-plan',
      title: 'Make the plan easier to follow',
      reason:
        i.foodDays < LOGGED_DAYS
          ? `Food was logged on ${i.foodDays} of 7 days. We keep your calories the same this week. Eat your usual meals and log them.`
          : 'The plan felt hard 2 weeks in a row. We keep your calories the same. Swap foods you dislike for ones you enjoy.',
      habit: HABITS.diet,
      evidence: 'follow-plan',
      holdCalories: true,
    }
  if (losing && s.worn)
    return {
      kind: 'diet-break',
      title: 'Think about a diet break',
      reason: 'You felt hungry and tired 2 weeks in a row. We keep your calories the same this week. After 8 weeks of eating less, a 2-week break may help.',
      habit,
      evidence: 'diet-break',
      holdCalories: true,
    }
  if (s.poorSleep)
    return {
      kind: 'rest',
      title: 'Sleep and rest first',
      reason: `Sleep was poor 2 weeks in a row. Keep your sets the same, and add none this week.${losing ? ' We keep your calories the same too.' : ''}`,
      habit: HABITS.sleep,
      evidence: 'sleep',
      holdCalories: losing,
    }
  if (i.plannedDays && i.plannedDays > 2 && i.workouts * 2 < i.plannedDays && low(week.training))
    return {
      kind: 'fewer-days',
      title: 'Try fewer training days',
      reason: `You did ${i.workouts} of ${i.plannedDays} workouts. A plan you can keep beats a big plan. Try ${i.plannedDays - 1} days a week.`,
      habit: HABITS.training,
      evidence: 'fewer-days',
      holdCalories: false,
    }
  return {
    kind: 'keep-going',
    title: 'Keep going',
    reason: losing || i.goal === 'gain' ? 'Your week looks good. The Food tab has your weekly calorie check.' : 'Your week looks good. Keep doing what works.',
    habit,
    evidence: 'steady',
    holdCalories: false,
  }
}
