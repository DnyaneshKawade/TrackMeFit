// Patterns in your logs (spec T-192): plain facts from the person's own food
// and workout logs, like "On weekends you eat about 450 calories more." No
// blame and no advice. Pure, no I/O; each pattern says what it is based on.

import type { Meal } from '../log/types'

export interface PatternFood {
  loggedOn: string
  meal: Meal
  kcal: number
  proteinG: number
}

export interface PatternWorkout {
  performedOn: string
  skipped?: unknown
}

export interface Pattern {
  id: 'weekend' | 'protein-meal' | 'skip-day' | 'train-day' | 'move-day'
  text: string
  /** What the pattern is based on, in plain words. */
  basis: string
}

/** Days needed on each side before comparing weekends and weekdays. */
const MIN_WEEKEND_DAYS = 2
const MIN_WEEKDAYS = 4
/** A gap smaller than this is not worth saying. */
const MIN_KCAL_GAP = 250
/** A day with less than this logged is likely half-logged and left out. */
const MIN_DAY_KCAL = 600
const MIN_SKIPS = 3
const MIN_TRAIN_DAY = 4

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MEAL_WORDS: Record<Meal, string> = { breakfast: 'Breakfast', lunch: 'Lunch', snacks: 'Snacks', dinner: 'Dinner' }
const weekday = (iso: string) => new Date(`${iso}T00:00:00`).getDay()
const round50 = (n: number) => Math.round(n / 50) * 50
const avg = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length

/** Food patterns from full days only, before today. */
function foodPatterns(food: PatternFood[], today: string): Pattern[] {
  const days = new Map<string, { kcal: number; byMeal: Map<Meal, number> }>()
  for (const e of food) {
    if (e.loggedOn >= today) continue
    const d = days.get(e.loggedOn) ?? { kcal: 0, byMeal: new Map() }
    d.kcal += e.kcal
    d.byMeal.set(e.meal, (d.byMeal.get(e.meal) ?? 0) + e.proteinG)
    days.set(e.loggedOn, d)
  }
  const full = [...days].filter(([, d]) => d.kcal >= MIN_DAY_KCAL)
  const out: Pattern[] = []
  const weekend = full.filter(([date]) => [0, 6].includes(weekday(date))).map(([, d]) => d.kcal)
  const weekdays = full.filter(([date]) => ![0, 6].includes(weekday(date))).map(([, d]) => d.kcal)
  if (weekend.length >= MIN_WEEKEND_DAYS && weekdays.length >= MIN_WEEKDAYS) {
    const gap = round50(avg(weekend) - avg(weekdays))
    if (Math.abs(gap) >= MIN_KCAL_GAP)
      out.push({
        id: 'weekend',
        text: `On weekends you eat about ${Math.abs(gap)} calories ${gap > 0 ? 'more' : 'less'} than on weekdays.`,
        basis: `From ${weekend.length} weekend days and ${weekdays.length} weekdays.`,
      })
  }
  // Which main meal has the least protein, on days it was logged.
  const meals: Meal[] = ['breakfast', 'lunch', 'dinner']
  const per = meals
    .map((m) => ({ m, xs: full.filter(([, d]) => d.byMeal.has(m)).map(([, d]) => d.byMeal.get(m)!) }))
    .filter((x) => x.xs.length >= MIN_WEEKDAYS)
    .map((x) => ({ m: x.m, g: avg(x.xs), n: x.xs.length }))
  if (per.length === meals.length) {
    const low = per.reduce((a, b) => (b.g < a.g ? b : a))
    const high = per.reduce((a, b) => (b.g > a.g ? b : a))
    if (high.g - low.g >= 10)
      out.push({
        id: 'protein-meal',
        text: `${MEAL_WORDS[low.m]} has the least protein: about ${Math.round(low.g)} g.`,
        basis: `From ${low.n} days with ${MEAL_WORDS[low.m].toLowerCase()} logged.`,
      })
  }
  return out
}

/** Workout patterns: the day most skips fall on, and the most regular day. */
function workoutPatterns(workouts: PatternWorkout[]): Pattern[] {
  const out: Pattern[] = []
  const skips = new Array(7).fill(0)
  const trained = new Array(7).fill(0)
  const trainedDates = new Set<string>()
  for (const w of workouts) {
    if (w.skipped) skips[weekday(w.performedOn)]++
    else if (!trainedDates.has(w.performedOn)) {
      trainedDates.add(w.performedOn)
      trained[weekday(w.performedOn)]++
    }
  }
  const allSkips = skips.reduce((s, x) => s + x, 0)
  const skipDay = skips.indexOf(Math.max(...skips))
  if (allSkips >= MIN_SKIPS && skips[skipDay] * 2 >= allSkips)
    out.push({ id: 'skip-day', text: `Most of your skipped workouts are on ${DAY_NAMES[skipDay]}.`, basis: `${skips[skipDay]} of ${allSkips} skips.` })
  const best = Math.max(...trained)
  if (best >= MIN_TRAIN_DAY) {
    const day = trained.indexOf(best)
    out.push({ id: 'train-day', text: `${DAY_NAMES[day]} is your most regular workout day.`, basis: `${best} workouts on ${DAY_NAMES[day]}.` })
  }
  // Offer a move for the skipped day (T-232): the next free day after it,
  // with no workouts and no skips, so the plan's days stay apart.
  if (out.some((p) => p.id === 'skip-day')) {
    const to = [1, 2, 3, 4, 5, 6].map((n) => (skipDay + n) % 7).find((d) => skips[d] === 0 && trained[d] === 0)
    if (to !== undefined)
      out.push({
        id: 'move-day',
        text: `Try moving your ${DAY_NAMES[skipDay]} workout to ${DAY_NAMES[to]}.`,
        basis: `${DAY_NAMES[to]} is free: no workouts or skips there.`,
      })
  }
  return out
}

export function patterns(food: PatternFood[], workouts: PatternWorkout[], today: string): Pattern[] {
  return [...foodPatterns(food, today), ...workoutPatterns(workouts)]
}
