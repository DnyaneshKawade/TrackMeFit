// "Download my report" (spec T-188): the server's totals for a period as
// plain sentences. Pure: no I/O. Stats only, never the raw rows.

export interface Report {
  food: {
    days: number
    first_day: string | null
    avg_kcal: number | null
    avg_protein: number | null
    days_with_target: number
    days_near_target: number
    target: { kcal: number; protein_g: number } | null
    top_foods: { name: string; times: number }[]
  }
  workouts: {
    count: number
    first_day: string | null
    sets: number
    best: { exercise_id: string; kg: number; sets: number }[]
  }
  progress: {
    weigh_ins: number
    first_weight: { on: string; kg: number } | null
    last_weight: { on: string; kg: number } | null
    first_waist: { on: string; cm: number } | null
    last_waist: { on: string; cm: number } | null
    photos: number
  }
}

/** The periods people pick: days back, or null for all time. */
export const REPORT_PERIODS = [
  { days: 30, label: '30 days' },
  { days: 90, label: '90 days' },
  { days: null, label: 'All time' },
] as const

export interface ReportText {
  food: string[]
  workouts: string[]
  progress: string[]
}

const fmt = (n: number) => Math.round(n).toLocaleString('en-IN')
const one = (n: number) => Math.round(n * 10) / 10
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000) + 1
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

/** Each stat as a short sentence. `periodDays` is null for all time;
 * `nameOf` turns an exercise id into its name. */
export function reportText(r: Report, periodDays: number | null, today: string, nameOf: (id: string) => string): ReportText {
  const food: string[] = []
  const f = r.food
  if (!f.days) food.push('No food logged in this time.')
  else {
    food.push(`You logged food on ${plural(f.days, 'day')}.`)
    if (f.avg_kcal !== null) food.push(`On those days you ate about ${fmt(f.avg_kcal)} calories.`)
    if (f.avg_protein !== null) food.push(`You ate about ${fmt(f.avg_protein)} g protein a day.`)
    if (f.target) food.push(`Your target now is ${fmt(f.target.kcal)} calories and ${fmt(f.target.protein_g)} g protein.`)
    // Near target: within 10% of that day's calorie target.
    if (f.days_with_target) food.push(`You were close to your calorie target on ${f.days_near_target} of ${plural(f.days_with_target, 'day')}.`)
    if (f.top_foods.length) food.push(`Your most logged foods: ${f.top_foods.map((x) => x.name).join(', ')}.`)
  }

  const workouts: string[] = []
  const w = r.workouts
  if (!w.count) workouts.push('No workouts logged in this time.')
  else {
    workouts.push(`You did ${plural(w.count, 'workout')} with ${plural(w.sets, 'set')}.`)
    // A week a workout counts from the period start, or from the first workout for all time.
    const span = periodDays ?? (w.first_day ? daysBetween(w.first_day, today) : 7)
    const weeks = Math.max(1, span / 7)
    workouts.push(`That is about ${plural(one(w.count / weeks), 'workout')} a week.`)
    for (const b of w.best) workouts.push(`${nameOf(b.exercise_id)}: best ${one(b.kg)} kg, over ${plural(b.sets, 'set')}.`)
  }

  const progress: string[] = []
  const p = r.progress
  if (!p.weigh_ins) progress.push('No weigh-ins in this time.')
  else if (p.first_weight && p.last_weight) {
    const change = one(p.last_weight.kg - p.first_weight.kg)
    progress.push(`You weighed in ${plural(p.weigh_ins, 'time')}.`)
    progress.push(
      change === 0 || p.weigh_ins < 2
        ? `Your weight is ${one(p.last_weight.kg)} kg.`
        : `Your weight went from ${one(p.first_weight.kg)} kg to ${one(p.last_weight.kg)} kg.`,
    )
  }
  if (p.first_waist && p.last_waist && p.first_waist.on !== p.last_waist.on)
    progress.push(`Your waist went from ${one(p.first_waist.cm)} cm to ${one(p.last_waist.cm)} cm.`)
  else if (p.last_waist) progress.push(`Your waist is ${one(p.last_waist.cm)} cm.`)
  if (p.photos) progress.push(`You took ${plural(p.photos, 'progress photo')}.`)
  return { food, workouts, progress }
}
