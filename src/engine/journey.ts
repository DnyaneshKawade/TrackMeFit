// The journey bar (spec T-159): where the person is on their path, from
// Start to Goal. It moves to "Steady progress" when the app has learned the
// person's burn (T-150). Pure, with a reason.

import { trendWeights, type WeighIn } from './diet'

export const JOURNEY = ['Start', 'Learning your body', 'Steady progress', 'Goal'] as const

export interface JourneyInput {
  today: string
  /** The first day the person logged food; null if never. */
  firstFoodOn: string | null
  /** The burn learned from 3 weeks of weight and food; null until then. */
  learnedBurn: number | null
  goal: 'lose' | 'gain' | 'recomp' | 'maintain' | null
  /** The goal weight; null without one. */
  targetKg: number | null
  weighIns: WeighIn[]
}

export interface Journey {
  /** 0 to 3, an index into JOURNEY. */
  stage: number
  reason: string
}

/** The first week is the Start. */
export const START_DAYS = 7

const dayNo = (iso: string) => Math.round(Date.parse(iso + 'T00:00:00Z') / 86_400_000)

export function journeyStage(i: JourneyInput): Journey {
  if ((i.goal === 'lose' || i.goal === 'gain') && i.targetKg && i.weighIns.length) {
    // The average weight, so one light morning doesn't count as the goal.
    const trend = trendWeights(i.weighIns)
    const kg = trend[trend.length - 1].kg
    if (i.goal === 'lose' ? kg <= i.targetKg : kg >= i.targetKg) return { stage: 3, reason: 'You reached your goal weight. Well done.' }
  }
  if (i.learnedBurn) return { stage: 2, reason: 'We know how much you burn. Your plan fits your body now.' }
  if (i.firstFoodOn && dayNo(i.today) - dayNo(i.firstFoodOn) >= START_DAYS)
    return { stage: 1, reason: 'We are learning how much you burn. Keep logging food and weight.' }
  return { stage: 0, reason: 'This is your first week. Log food and weight most days.' }
}
