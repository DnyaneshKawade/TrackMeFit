// Small wins and milestones (spec T-148): calm messages for the first meal,
// the first workout, a full week of logging, every 2 kg toward the goal, 10
// and 25 workouts, and protein on 5 days of a week. Pure functions, no I/O.
// Each win has a stable id, so the app shows it once.

import { trendWeights, type WeighIn } from './diet'

export interface Win {
  id: string
  /** The calm message, with one emoji (docs/words.md). */
  message: string
}

export interface WinInput {
  today: string
  /** Monday of this week. */
  weekStart: string
  /** The first day the person ever logged food; null if never. */
  firstFoodOn: string | null
  /** Protein eaten on each day of this week with food logged. */
  weekProtein: Map<string, number>
  /** The daily protein target; null without one. */
  proteinTarget: number | null
  /** Workouts done, skipped days left out; null when unknown. */
  workouts: number | null
  weighIns: WeighIn[]
  /** Which way the goal weight is. Other goals get no weight wins. */
  goal: 'lose' | 'gain' | null
  /** The burn first learned from 3 weeks of weight and food (T-150). */
  learnedBurn?: number | null
}

/** Weight wins come in steps of this many kg. */
export const KG_STEP = 2
/** Workout counts that get a win. */
export const WORKOUT_MILESTONES = [10, 25]
/** A workout win shows only this soon after the count is reached, so old
 * users don't get a "10 workouts" note at 40. */
const WORKOUT_WINDOW = 3
/** Protein days a week for a win, at 90 % of the target or more. */
export const PROTEIN_DAYS = 5
const PROTEIN_SHARE = 0.9

/** Every win earned now, bigger milestones first. The app shows the first
 * one not seen yet. */
export function earnedWins(i: WinInput): Win[] {
  const out: Win[] = []
  if (i.firstFoodOn === i.today) out.push({ id: 'first-meal', message: 'Your first meal is logged. Small steps add up. 🎉' })

  if (i.workouts === 1) out.push({ id: 'first-workout', message: 'Your first workout is done. The first one is the hardest. 🎉' })
  for (const n of WORKOUT_MILESTONES)
    if (i.workouts !== null && i.workouts >= n && i.workouts < n + WORKOUT_WINDOW)
      out.push({ id: `workouts-${n}`, message: n === 10 ? '10 workouts done. You are someone who trains now. 🎉' : '25 workouts done. This is a real habit now. 🎉' })

  // A full week: food on all 7 days, Monday to Sunday.
  if (i.weekProtein.size >= 7) out.push({ id: `full-week-${i.weekStart}`, message: 'You logged food every day this week. Well done. 🎉' })

  if (i.proteinTarget) {
    const days = [...i.weekProtein.values()].filter((g) => g >= i.proteinTarget! * PROTEIN_SHARE).length
    if (days >= PROTEIN_DAYS) out.push({ id: `protein-${i.weekStart}`, message: `You reached your protein goal ${days} days this week. 🎉` })
  }

  // Weight: the average weight, so one heavy or light morning doesn't count.
  if (i.goal && i.weighIns.length >= 2) {
    const trend = trendWeights(i.weighIns)
    const moved = (trend[trend.length - 1].kg - i.weighIns.reduce((a, b) => (a.date <= b.date ? a : b)).kg) * (i.goal === 'lose' ? -1 : 1)
    const step = Math.floor(moved / KG_STEP + 1e-9) * KG_STEP
    if (step >= KG_STEP)
      out.push({ id: `kg-${i.goal}-${step}`, message: `You have ${i.goal === 'lose' ? 'lost' : 'gained'} ${step} kg since you started. 🎉` })
  }
  // The biggest moment: the app now knows how much this person burns.
  if (i.learnedBurn)
    out.push({ id: 'body-learned', message: `We now know your body. You burn about ${i.learnedBurn.toLocaleString('en-IN')} calories a day. 🎉` })
  return out.reverse()
}

/** The win to show today: the newest one not seen yet. */
export function winToShow(wins: Win[], seen: ReadonlySet<string>): Win | null {
  return wins.find((w) => !seen.has(w.id)) ?? null
}
