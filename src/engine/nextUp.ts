// "Next up" on Today (spec T-267): one card with the one thing to do now,
// which changes through the day. A good coach doesn't hand you a list; they
// say what's next. If you eat the same thing for that meal most days, the
// card offers it in one tap. Pure, no I/O; every card says why.

import type { Meal } from '../log/types'
import type { WorkoutToday } from './today'

export type NextKind = 'weigh' | 'meal' | 'workout' | 'done'

export interface NextUp {
  kind: NextKind
  meal?: Meal
  title: string
  reason: string
}

/** Meals are due from these hours (24-hour clock). */
export const MEAL_FROM: Record<'breakfast' | 'lunch' | 'dinner', number> = { breakfast: 5, lunch: 12, dinner: 19 }
/** Weigh-ins are asked for before this hour, like the tip on Progress. */
export const WEIGH_BEFORE = 11
/** Workouts are offered from this hour if the meals so far are logged. */
export const WORKOUT_FROM = 16

const NAME = { breakfast: 'breakfast', lunch: 'lunch', dinner: 'dinner' } as const
const ORDER = ['breakfast', 'lunch', 'dinner'] as const

export interface NextInput {
  hour: number
  logged: Set<Meal>
  /** Names of the usual foods for each meal, if any. */
  usual: Partial<Record<Meal, string>>
  workout: WorkoutToday
  workoutName: string | null
  weighedIn: boolean
  /** True when the person weighs in at all, so we don't nag new people. */
  weighs: boolean
}

export function nextUp(x: NextInput): NextUp {
  if (x.weighs && !x.weighedIn && x.hour < WEIGH_BEFORE)
    return { kind: 'weigh', title: 'Weigh in', reason: 'Morning, before you eat, gives the truest number.' }
  const due = ORDER.filter((m) => x.hour >= MEAL_FROM[m] && !x.logged.has(m))
  // The newest due meal comes first; an earlier missed one can wait.
  const meal = due[due.length - 1]
  const workoutDue = x.workout === 'todo' && x.hour >= WORKOUT_FROM
  if (meal && !(workoutDue && meal !== 'dinner')) {
    const usual = x.usual[meal]
    // Past its time: the next meal's time has come, or a later meal is in.
    const i = ORDER.indexOf(meal)
    const late = ORDER.slice(i + 1).some((m) => x.hour >= MEAL_FROM[m] || x.logged.has(m))
    if (usual) return { kind: 'meal', meal, title: `Your usual ${NAME[meal]}?`, reason: usual }
    return { kind: 'meal', meal, title: `Add ${NAME[meal]}`, reason: late ? 'If you had it, add it now.' : 'Log it soon after eating. It is easier to remember.' }
  }
  if (workoutDue)
    return { kind: 'workout', title: x.workoutName ? `Workout: ${x.workoutName}` : 'Time for your workout', reason: 'Your plan has one today.' }
  const missed = due[0]
  if (missed) return { kind: 'meal', meal: missed, title: `Add ${NAME[missed]}`, reason: 'If you had it, add it now.' }
  const next = ORDER.find((m) => !x.logged.has(m))
  if (next)
    return { kind: 'done', title: 'All caught up', reason: `Next: ${NAME[next]}${x.usual[next] ? `, your usual ${x.usual[next]}` : ''}.` }
  return { kind: 'done', title: 'All caught up', reason: x.workout === 'todo' ? 'Your workout is still to do.' : 'Every meal is in. Well done!' }
}
