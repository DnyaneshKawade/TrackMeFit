// The drop-off radar (spec T-294). Clients log less for weeks before they
// quit, so this compares each client with their OWN usual weeks, not with a
// fixed bar. It also watches the first weeks: a small early change is one of
// the strongest signs people stop (Greenberg 2009, DIRECT trial). Each flag
// has a plain reason and a kind message the coach can send. Pure, no I/O.

import { trendWeights } from './diet'
import type { ClientSummary } from './attention'
import type { EvidenceId } from './evidence'

export interface Activity {
  coachedSince: string
  /** Days with food in each of the last 4 weeks, this week first. */
  foodWeeks: number[]
  /** Days with a workout in each of the last 4 weeks, this week first. */
  workoutWeeks: number[]
  lastCheckIn: string | null
}

export type RiskSign = 'quiet' | 'logging-down' | 'training-down' | 'check-in-missed' | 'slow-start'

export interface DropRisk {
  level: 'at-risk' | 'drifting'
  signs: RiskSign[]
  reasons: string[]
  message: string
  evidence: EvidenceId
  score: number
}

const DAY = 86_400_000
const days = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY)
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length

const WEIGHT: Record<RiskSign, number> = { quiet: 2, 'logging-down': 2, 'slow-start': 2, 'training-down': 1, 'check-in-missed': 1 }

const MESSAGES: Record<RiskSign, (n: string) => string> = {
  quiet: (n) => `Hi ${n}, I haven't seen you log for a few days. Everything okay? Just log one meal today.`,
  'logging-down': (n) => `Hi ${n}, this week looked busier. What got in the way? Let's pick one easy step.`,
  'slow-start': (n) => `Hi ${n}, the first weeks are the hardest. You kept your habits going. The scale catches up.`,
  'training-down': (n) => `Hi ${n}, fewer workouts this week. Want a shorter plan for busy days? 20 minutes counts.`,
  'check-in-missed': (n) => `Hi ${n}, I missed your check-in. Send it when you can. It helps me help you.`,
}

/** Weight change since coaching started, as a share; null without data. */
function changeSince(c: ClientSummary, since: string): number | null {
  const trend = trendWeights(c.weighIns)
  const start = trend.find((w) => w.date >= since)
  const last = trend[trend.length - 1]
  if (!start || !last || days(start.date, last.date) < 7) return null
  return (last.kg - start.kg) / start.kg
}

/** Signs that the client may drop off, or null when all looks fine. */
export function dropRisk(c: ClientSummary, a: Activity, today: string): DropRisk | null {
  const coached = days(a.coachedSince, today)
  const first = c.name.split(' ')[0] || c.name
  const signs: RiskSign[] = []
  const reasons: string[] = []

  const quietFor = c.lastFoodOn ? days(c.lastFoodOn, today) : coached
  if (quietFor >= 4 && coached >= 4) {
    signs.push('quiet')
    reasons.push(c.lastFoodOn ? `No food logged for ${quietFor} days.` : 'No food logged since joining.')
  }

  const [foodNow, ...foodBefore] = a.foodWeeks
  const usualFood = mean(foodBefore)
  if (coached >= 14 && usualFood >= 3 && foodNow <= usualFood / 2 && !signs.includes('quiet')) {
    signs.push('logging-down')
    reasons.push(`Food logged on ${foodNow} days this week. Usually about ${Math.round(usualFood)}.`)
  }

  const [workNow, ...workBefore] = a.workoutWeeks
  const usualWork = mean(workBefore)
  if (coached >= 14 && usualWork >= 2 && workNow <= usualWork / 2) {
    signs.push('training-down')
    reasons.push(`${workNow} workouts this week. Usually about ${Math.round(usualWork)}.`)
  }

  if (a.lastCheckIn && days(a.lastCheckIn, today) > 13) {
    signs.push('check-in-missed')
    reasons.push('No check-in last week.')
  }

  const early = changeSince(c, a.coachedSince)
  if ((c.goal === 'lose' || c.goal === 'recomp') && coached >= 10 && coached <= 28 && early !== null && early > -0.005) {
    signs.push('slow-start')
    reasons.push('Little weight change in the first weeks. This is when people often quit.')
  }

  if (!signs.length) return null
  const score = signs.reduce((s, x) => s + WEIGHT[x], 0)
  if (score < 2) return null
  signs.sort((x, y) => WEIGHT[y] - WEIGHT[x])
  return {
    level: score >= 3 ? 'at-risk' : 'drifting',
    signs,
    reasons,
    message: MESSAGES[signs[0]](first),
    evidence: signs[0] === 'slow-start' ? 'early-results' : 'drop-off',
    score,
  }
}
