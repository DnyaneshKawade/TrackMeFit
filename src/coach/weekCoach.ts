// Reads what the weekly coach needs (spec T-230): this week's check and the
// two before it, weigh-ins, and one range read each for food and workouts.
// The decision itself is in src/engine/coach.ts.

import { coachWeek, type CoachAdvice, type CoachGoal, type WeekScores } from '../engine/coach'
import { trendChange } from '../engine/steps'
import { shiftDate } from '../log/types'
import type { LogEntry } from '../log/types'
import type { WeighIn } from '../progress/types'
import type { SessionSummary } from '../training/types'
import { weekStart, type CheckIn } from './checkIns'

export interface CoachData {
  /** Newest first, as CheckInStore.list gives them. */
  checks: CheckIn[]
  weighIns: WeighIn[]
  /** Food logged in the last 7 days. */
  food: LogEntry[]
  /** Workouts in the last 7 days. */
  workouts: SessionSummary[]
  goal: CoachGoal
  plannedDays: number | null
  today: string
}

/** The 7 days the coach looks at: today and the 6 before. */
export const coachRange = (today: string) => ({ from: shiftDate(today, -6), to: today })

/** Weight change a week as a share of the latest average weight, over 2 weeks. */
export function weeklyRate(weighIns: WeighIn[], today: string): number | null {
  const change = trendChange(weighIns, today, 14)
  const last = weighIns[weighIns.length - 1]
  if (!change || !last || change.days <= 0) return null
  return (change.kg / change.days) * 7 / last.kg
}

const scores = (c: CheckIn): WeekScores => ({ energy: c.energy, sleep: c.sleep, mood: c.mood, diet: c.diet, training: c.training, hunger: c.hunger })

/** Checks for this week and the weeks right before it, without gaps. */
function recentChecks(checks: CheckIn[], today: string): CheckIn[] {
  const out: CheckIn[] = []
  let monday = weekStart(today)
  for (const c of checks) {
    if (c.weekStart !== monday) break
    out.push(c)
    monday = shiftDate(monday, -7)
  }
  return out
}

/** This week's advice, or null when this week has no check yet. */
export function adviceFrom(d: CoachData): CoachAdvice | null {
  const checks = recentChecks(d.checks, d.today)
  if (!checks.length) return null
  const { from } = coachRange(d.today)
  const foodDays = new Set(d.food.filter((e) => e.loggedOn >= from && e.loggedOn <= d.today).map((e) => e.loggedOn)).size
  const workouts = d.workouts.filter((w) => w.performedOn >= from && w.performedOn <= d.today && !w.skipped).length
  return coachWeek({
    checks: checks.map(scores),
    goal: d.goal,
    ratePerWeek: weeklyRate(d.weighIns, d.today),
    foodDays,
    workouts,
    plannedDays: d.plannedDays,
  })
}
