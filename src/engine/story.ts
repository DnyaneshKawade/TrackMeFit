// "Since you started" (spec T-158): the story of the person's change so far,
// told in a few short lines at the top of Progress. Pure, with a reason.

import { trendWeights, type WeighIn } from './diet'

export type StoryGoal = 'lose' | 'maintain' | 'gain' | 'recomp'

export interface StoryInput {
  weighIns: WeighIn[]
  /** Waist sizes by date, oldest first or in any order. */
  waists: { date: string; cm: number }[]
  workouts: number
  goal: StoryGoal | null
  today: string
}

export interface Story {
  /** "6 weeks" or "10 days". */
  since: string
  lines: string[]
  reason: string
}

/** The story waits for a week, so the first days don't look like a result. */
export const STORY_DAYS = 7

/** Weight changes smaller than this count as steady. */
const STEADY_KG = 0.3

const dayNo = (iso: string) => Math.round(Date.parse(iso + 'T00:00:00Z') / 86_400_000)
const one = (n: number) => Math.round(Math.abs(n) * 10) / 10

function weightLine(weighIns: WeighIn[], goal: StoryGoal | null): string | null {
  if (weighIns.length < 2) return null
  const sorted = [...weighIns].sort((a, b) => a.date.localeCompare(b.date))
  const first = sorted[0].kg
  const now = trendWeights(sorted)[sorted.length - 1].kg
  const change = now - first
  if (Math.abs(change) < STEADY_KG) return `Your weight is steady at about ${one(now)} kg.`
  const down = change < 0
  if (goal === 'lose' && down) return `You are ${one(change)} kg lighter.`
  if (goal === 'gain' && !down) return `You gained ${one(change)} kg.`
  if (goal === 'lose' || goal === 'gain') return `Your weight is ${one(change)} kg ${down ? 'down' : 'up'}. Bodies go up and down. Your plan keeps going.`
  return `Your weight moved ${one(change)} kg ${down ? 'down' : 'up'}.`
}

function waistLine(waists: { date: string; cm: number }[]): string | null {
  if (waists.length < 2) return null
  const sorted = [...waists].sort((a, b) => a.date.localeCompare(b.date))
  const change = sorted[sorted.length - 1].cm - sorted[0].cm
  if (Math.abs(change) < 0.5) return null
  return change < 0 ? `Your waist is ${one(change)} cm smaller.` : `Your waist is ${one(change)} cm bigger.`
}

/** The story so far, or null in the first week or when there is nothing to tell. */
export function sinceYouStarted(i: StoryInput): Story | null {
  const dates = [...i.weighIns.map((w) => w.date), ...i.waists.map((w) => w.date)]
  if (!dates.length) return null
  const start = dates.reduce((a, b) => (a < b ? a : b))
  const days = dayNo(i.today) - dayNo(start)
  if (days < STORY_DAYS) return null
  const lines = [weightLine(i.weighIns, i.goal), waistLine(i.waists), i.workouts > 0 ? `You did ${i.workouts} workout${i.workouts === 1 ? '' : 's'}.` : null].filter(
    (l): l is string => l !== null,
  )
  if (!lines.length) return null
  const weeks = Math.floor(days / 7)
  return {
    since: days < 14 ? `${days} days` : `${weeks} weeks`,
    lines,
    reason: 'Your first weigh-in and waist, against the latest numbers.',
  }
}
