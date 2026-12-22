// Challenges (spec T-216): ready-made goals a person joins, alone or with
// friends. Each runs for a set number of days from the day it is joined.
// Pure functions, no I/O. Every result carries a plain-language reason.

export type ChallengeKind = 'food-days' | 'workouts' | 'weigh-ins' | 'workout-weeks'

export interface Challenge {
  id: string
  title: string
  /** One short line under the title. */
  what: string
  kind: ChallengeKind
  /** How many to reach. For workout-weeks, weeks with 3 or more workouts. */
  target: number
  /** Days the challenge runs, counting the day it starts. */
  days: number
  emoji: string
}

export const CHALLENGES: Challenge[] = [
  { id: 'food-21', title: 'Log food 21 days', what: 'Log at least one meal on 21 of the next 30 days.', kind: 'food-days', target: 21, days: 30, emoji: '🍽️' },
  { id: 'workouts-12', title: '12 workouts in a month', what: 'Finish 12 workouts in the next 30 days.', kind: 'workouts', target: 12, days: 30, emoji: '🏋️' },
  { id: 'three-a-week', title: '3 a week for 4 weeks', what: 'Do 3 workouts every week for 4 weeks.', kind: 'workout-weeks', target: 4, days: 28, emoji: '🔥' },
  { id: 'weigh-8', title: 'Weigh in 8 times', what: 'Log your weight 8 times in the next 30 days.', kind: 'weigh-ins', target: 8, days: 30, emoji: '⚖️' },
  { id: 'food-7', title: 'One week of food', what: 'Log food every day for 7 days.', kind: 'food-days', target: 7, days: 7, emoji: '🌱' },
]

export const challengeById = new Map(CHALLENGES.map((c) => [c.id, c]))

/** Days that count: food logged, workouts done and weigh-ins. Dates are YYYY-MM-DD. */
export interface ChallengeData {
  foodDays: Set<string>
  /** One date per workout done; a date can repeat. */
  workoutDates: string[]
  weighInDays: Set<string>
}

export interface ChallengeProgress {
  done: number
  target: number
  /** Days left after today, 0 on the last day. */
  daysLeft: number
  /** The last day, YYYY-MM-DD. */
  endsOn: string
  state: 'going' | 'won' | 'ended'
  reason: string
}

const addDays = (iso: string, n: number) => {
  const d = new Date(iso + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86_400_000)

/** The last day of a challenge started on startedOn. */
export function endOf(c: Challenge, startedOn: string): string {
  return addDays(startedOn, c.days - 1)
}

/** How far along a joined challenge is, today. */
export function progressOf(c: Challenge, startedOn: string, today: string, data: ChallengeData): ChallengeProgress {
  const endsOn = endOf(c, startedOn)
  const last = today < endsOn ? today : endsOn
  const inside = (d: string) => d >= startedOn && d <= last
  let done: number
  if (c.kind === 'food-days') done = [...data.foodDays].filter(inside).length
  else if (c.kind === 'weigh-ins') done = [...data.weighInDays].filter(inside).length
  else if (c.kind === 'workouts') done = data.workoutDates.filter(inside).length
  else {
    // Weeks are 7-day blocks from the start day, so every week is whole.
    const perWeek = new Map<number, number>()
    for (const d of data.workoutDates.filter(inside)) {
      const w = Math.floor(daysBetween(startedOn, d) / 7)
      perWeek.set(w, (perWeek.get(w) ?? 0) + 1)
    }
    done = [...perWeek.values()].filter((n) => n >= 3).length
  }
  done = Math.min(done, c.target)
  const daysLeft = Math.max(0, daysBetween(today, endsOn))
  if (done >= c.target) return { done, target: c.target, daysLeft, endsOn, state: 'won', reason: `You reached ${c.target}. Challenge done!` }
  if (today > endsOn) return { done, target: c.target, daysLeft: 0, endsOn, state: 'ended', reason: `It ended at ${done} of ${c.target}. You can start it again.` }
  const left = c.target - done
  const unit = unitOf(c, left)
  const reason = daysLeft === 0 ? `Last day. ${left} more ${unit} to go.` : `${left} more ${unit} to go, with ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left.`
  return { done, target: c.target, daysLeft, endsOn, state: 'going', reason }
}

function unitOf(c: Challenge, n: number): string {
  const one = n === 1
  if (c.kind === 'food-days') return one ? 'day' : 'days'
  if (c.kind === 'weigh-ins') return one ? 'weigh-in' : 'weigh-ins'
  if (c.kind === 'workouts') return one ? 'workout' : 'workouts'
  return one ? 'week' : 'weeks'
}
