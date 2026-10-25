// More on training days, less on rest days (spec T-047). Opt-in: the
// person picks their training days. The week adds up to the same calories,
// and only carbs move, since protein and fat needs don't change by day.
// 10% is a common coaching pick (inferred). Pure, no I/O.

import { calorieFloor, type Sex } from './diet'

export interface DayValues {
  kcal: number
  proteinG: number
  carbG: number
  fatG: number
}

export type DayKind = 'training' | 'rest' | 'same'

export interface DaySplit {
  values: DayValues
  kind: DayKind
  reason: string
}

/** Extra on a training day, as a share of the daily calories. */
export const TRAINING_SHARE = 0.1

const round10 = (n: number) => Math.round(n / 10) * 10

/** Monday 0 to Sunday 6, for a local date. */
export const weekdayOf = (date: string) => (new Date(date + 'T00:00:00Z').getUTCDay() + 6) % 7

/** The target for one day. `trainingDays` are weekdays, Monday 0 to Sunday 6. */
export function splitDay(base: DayValues, date: string, trainingDays: number[], sex: Sex, hasCoach = false): DaySplit {
  const days = new Set(trainingDays.filter((d) => d >= 0 && d <= 6))
  const t = days.size
  if (t === 0 || t === 7) return { values: base, kind: 'same', reason: 'Every day has the same target.' }
  let extra = round10(base.kcal * TRAINING_SHARE)
  let less = round10((extra * t) / (7 - t))
  // Rest days never go under the lowest safe calories without a coach.
  const floor = hasCoach ? 0 : calorieFloor(sex)
  if (base.kcal - less < floor) {
    less = Math.max(0, Math.floor((base.kcal - floor) / 10) * 10)
    extra = round10((less * (7 - t)) / t)
  }
  if (!extra || !less) return { values: base, kind: 'same', reason: 'Your calories are near the lowest safe level. So every day stays the same.' }
  const move = (kcal: number) => ({ ...base, kcal: base.kcal + kcal, carbG: Math.max(0, Math.round(base.carbG + kcal / 4)) })
  if (days.has(weekdayOf(date))) {
    return { values: move(extra), kind: 'training', reason: `Training day: ${extra} more calories, from carbs. Your week adds up the same.` }
  }
  return { values: move(-less), kind: 'rest', reason: `Rest day: ${less} fewer calories, from carbs. Training days get more.` }
}
