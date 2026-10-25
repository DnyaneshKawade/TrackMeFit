// "Your week" and "Your month" cards (spec T-149): wins first, then one next
// step. The month card also shows the weight before and after. Pure
// functions, no I/O. Nothing here is a sad message.

import { trendWeights, type WeighIn } from './diet'

export interface PeriodInput {
  kind: 'week' | 'month'
  /** First and last day, both included (YYYY-MM-DD). */
  start: string
  end: string
  /** Days with food logged. */
  foodDays: number
  /** Workouts done, skipped days left out. */
  workouts: number
  /** Days at 90 % of the protein target or more; null without a target. */
  proteinDays: number | null
  weighIns: WeighIn[]
  goal: 'lose' | 'gain' | null
}

export interface PeriodCard {
  /** Stable, so each card shows once. */
  id: string
  title: string
  wins: string[]
  /** One next step, with its reason. */
  next: string
  /** Month card only: the average weight on the first and last day. */
  before?: string
  after?: string
}

/** Food days a week that make a good habit. */
export const GOOD_FOOD_DAYS = 5
/** Workouts a week before the next step moves on from training. */
const GOOD_WORKOUTS = 2

const short = (date: string) => new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
const kg = (n: number) => `${Math.round(n * 10) / 10} kg`

/** The average weight at the start and the end, from weigh-ins up to the end. */
function weights(i: PeriodInput): { from: number; to: number } | null {
  const trend = trendWeights(i.weighIns.filter((w) => w.date <= i.end))
  const before = trend.filter((t) => t.date <= i.start)
  const inside = trend.filter((t) => t.date >= i.start)
  const from = before[before.length - 1] ?? inside[0]
  const to = trend[trend.length - 1]
  if (!from || !to || to.date < i.start || to.date === from.date) return null
  return { from: from.kg, to: to.kg }
}

export function periodCard(i: PeriodInput): PeriodCard {
  const span = i.kind === 'week' ? 'week' : 'month'
  const wins: string[] = []
  if (i.foodDays > 0) wins.push(`You logged food on ${i.foodDays} ${i.foodDays === 1 ? 'day' : 'days'}.`)
  if (i.workouts > 0) wins.push(`You did ${i.workouts} ${i.workouts === 1 ? 'workout' : 'workouts'}.`)
  if (i.proteinDays) wins.push(`You reached your protein goal on ${i.proteinDays} ${i.proteinDays === 1 ? 'day' : 'days'}.`)
  const w = weights(i)
  if (w && i.goal) {
    const moved = (w.to - w.from) * (i.goal === 'lose' ? -1 : 1)
    if (moved >= 0.1) wins.push(`Your average weight went ${i.goal === 'lose' ? 'down' : 'up'} ${kg(moved)}.`)
  }
  if (!wins.length) wins.push(`A new ${span} is a fresh start.`)

  // One next step: the first habit that has room to grow.
  const weeks = i.kind === 'week' ? 1 : 4
  const next =
    i.foodDays < GOOD_FOOD_DAYS * weeks
      ? `Try to log food on ${GOOD_FOOD_DAYS} days this week. It helps the app learn your body.`
      : i.proteinDays !== null && i.proteinDays < GOOD_FOOD_DAYS * weeks
        ? 'Try to reach your protein goal on one more day. Protein keeps your muscle.'
        : i.workouts < GOOD_WORKOUTS * weeks
          ? `Try to fit in ${GOOD_WORKOUTS} workouts this week. Strong muscles help at any weight.`
          : 'Keep the same plan this week. It is working.'

  const card: PeriodCard = { id: `${span}-${i.start}`, title: i.kind === 'week' ? 'Your week' : 'Your month', wins, next }
  if (i.kind === 'month' && w) {
    card.before = `${short(i.start)}: ${kg(w.from)}`
    card.after = `${short(i.end)}: ${kg(w.to)}`
  }
  return card
}

/** Last week (Monday to Sunday) and last month, from today. */
export function lastPeriods(today: string, weekStart: (d: string) => string, shift: (d: string, n: number) => string) {
  const monday = weekStart(today)
  const firstOfMonth = `${today.slice(0, 8)}01`
  const lastMonthEnd = shift(firstOfMonth, -1)
  return {
    week: { start: shift(monday, -7), end: shift(monday, -1) },
    month: { start: `${lastMonthEnd.slice(0, 8)}01`, end: lastMonthEnd },
  }
}

/** The days to read: last week, and last month in the first 7 days of a month. */
export function periodsToRead(today: string, weekStart: (d: string) => string, shift: (d: string, n: number) => string) {
  const { week, month } = lastPeriods(today, weekStart, shift)
  const periods = [...(Number(today.slice(8)) <= 7 ? [{ kind: 'month' as const, ...month }] : []), { kind: 'week' as const, ...week }]
  return {
    periods,
    from: periods.reduce((a, p) => (p.start < a ? p.start : a), week.start),
    to: periods.reduce((a, p) => (p.end > a ? p.end : a), week.end),
  }
}

/** The cards from one read of food and workouts, month first. A period with
 * no food and no workouts gets no card. */
export function periodCards(
  periods: { kind: 'week' | 'month'; start: string; end: string }[],
  food: { loggedOn: string; proteinG: number }[],
  sessions: { performedOn: string; skipped?: unknown }[],
  weighIns: WeighIn[],
  proteinTarget: number | null,
  goal: 'lose' | 'gain' | null,
): PeriodCard[] {
  const protein = new Map<string, number>()
  for (const e of food) protein.set(e.loggedOn, (protein.get(e.loggedOn) ?? 0) + e.proteinG)
  const inside = (d: string, p: { start: string; end: string }) => d >= p.start && d <= p.end
  return periods.flatMap((p) => {
    const days = [...protein].filter(([d]) => inside(d, p))
    const workouts = sessions.filter((s) => !s.skipped && inside(s.performedOn, p)).length
    if (!days.length && !workouts) return []
    const proteinDays = proteinTarget ? days.filter(([, g]) => g >= proteinTarget * 0.9).length : null
    return [periodCard({ ...p, foodDays: days.length, workouts, proteinDays, weighIns, goal })]
  })
}
