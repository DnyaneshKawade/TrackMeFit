// Badges you keep (spec T-217). Unlike wins, which show once as a note,
// badges stay on a shelf on Progress. Pure functions, no I/O. Each badge has
// a plain line saying how to earn it.

import { trendWeights, type WeighIn } from './diet'

export interface Badge {
  id: string
  name: string
  emoji: string
  /** How to earn it, shown while it is locked. */
  how: string
}

export const BADGES: Badge[] = [
  { id: 'first-meal', name: 'First meal', emoji: '🍽️', how: 'Log your first meal.' },
  { id: 'full-week', name: 'Full week', emoji: '📅', how: 'Log food on all 7 days of a week.' },
  { id: 'first-workout', name: 'First workout', emoji: '💪', how: 'Finish your first workout.' },
  { id: 'workouts-10', name: '10 workouts', emoji: '🏋️', how: 'Finish 10 workouts.' },
  { id: 'workouts-25', name: '25 workouts', emoji: '🔥', how: 'Finish 25 workouts.' },
  { id: 'workouts-50', name: '50 workouts', emoji: '⭐', how: 'Finish 50 workouts.' },
  { id: 'workouts-100', name: '100 workouts', emoji: '🏅', how: 'Finish 100 workouts.' },
  { id: 'weigh-ins-10', name: 'Steady scale', emoji: '⚖️', how: 'Log your weight 10 times.' },
  { id: 'kg-2', name: 'First 2 kg', emoji: '🎯', how: 'Move 2 kg toward your goal weight.' },
  { id: 'kg-5', name: '5 kg', emoji: '🚀', how: 'Move 5 kg toward your goal weight.' },
  { id: 'kg-10', name: '10 kg', emoji: '🌟', how: 'Move 10 kg toward your goal weight.' },
  { id: 'challenge-won', name: 'Challenge won', emoji: '🏆', how: 'Finish any challenge.' },
]

export interface BadgeInput {
  /** Food was ever logged. */
  foodStarted: boolean
  /** Food logged on all 7 days of some Monday to Sunday week. */
  fullWeek: boolean
  /** Workouts done, skipped days left out; null when unknown. */
  workouts: number | null
  weighIns: WeighIn[]
  goal: 'lose' | 'gain' | null
  challengeWon: boolean
}

/** Kg moved toward the goal, by the average weight, so one odd morning doesn't count. */
export function kgTowardGoal(weighIns: WeighIn[], goal: 'lose' | 'gain' | null): number {
  if (!goal || weighIns.length < 2) return 0
  const trend = trendWeights(weighIns)
  const first = weighIns.reduce((a, b) => (a.date <= b.date ? a : b)).kg
  return Math.max(0, (trend[trend.length - 1].kg - first) * (goal === 'lose' ? -1 : 1))
}

/** Ids of every badge earned from this data. */
export function earnedBadges(i: BadgeInput): Set<string> {
  const out = new Set<string>()
  if (i.foodStarted) out.add('first-meal')
  if (i.fullWeek) out.add('full-week')
  const w = i.workouts ?? 0
  if (w >= 1) out.add('first-workout')
  for (const n of [10, 25, 50, 100]) if (w >= n) out.add(`workouts-${n}`)
  if (i.weighIns.length >= 10) out.add('weigh-ins-10')
  const kg = kgTowardGoal(i.weighIns, i.goal) + 1e-9
  for (const n of [2, 5, 10]) if (kg >= n) out.add(`kg-${n}`)
  if (i.challengeWon) out.add('challenge-won')
  return out
}

/** Whether some Monday to Sunday week has food on all 7 days. */
export function hasFullWeek(days: Iterable<string>): boolean {
  const perWeek = new Map<string, number>()
  for (const d of new Set(days)) {
    const t = new Date(d + 'T00:00:00Z')
    t.setUTCDate(t.getUTCDate() - ((t.getUTCDay() + 6) % 7))
    const monday = t.toISOString().slice(0, 10)
    const n = (perWeek.get(monday) ?? 0) + 1
    if (n === 7) return true
    perWeek.set(monday, n)
  }
  return false
}

/** The shelf in order: earned badges first, in list order, then locked ones. */
export function shelf(earned: ReadonlySet<string>): { badge: Badge; earned: boolean }[] {
  const all = BADGES.map((badge) => ({ badge, earned: earned.has(badge.id) }))
  return [...all.filter((b) => b.earned), ...all.filter((b) => !b.earned)]
}
