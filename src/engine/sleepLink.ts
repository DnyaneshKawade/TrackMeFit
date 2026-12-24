// Sleep and hunger (spec T-270). A good coach notices what a person misses:
// in weeks of poor sleep, many people feel hungrier and find the plan harder.
// This looks across the person's own weekly checks and says so, kindly.
// Pure, no I/O.

import type { WeekScores } from './coach'

/** Sleep at or under this is a poor week; at or over GOOD is a good week. */
const POOR = 2
const GOOD = 4
/** Weeks needed on each side before saying anything. */
const MIN_WEEKS = 2
/** How much fuller (on the 1 to 5 scale) good-sleep weeks must be. */
const MIN_GAP = 1
/** Weeks looked at, newest first. */
const LOOK_BACK = 12

export interface SleepLink {
  /** What the weeks show. */
  what: 'hunger' | 'plan'
  text: string
  tip: string
  basis: string
}

const avg = (xs: number[]) => xs.reduce((s, x) => s + x, 0) / xs.length

/** The link between sleep and hunger (or sticking to the plan), or null. */
export function sleepLink(checks: WeekScores[]): SleepLink | null {
  const weeks = checks.slice(0, LOOK_BACK)
  const poor = weeks.filter((w) => w.sleep <= POOR)
  const good = weeks.filter((w) => w.sleep >= GOOD)
  if (poor.length < MIN_WEEKS || good.length < MIN_WEEKS) return null
  const basis = `From ${poor.length} weeks of poor sleep and ${good.length} of good sleep.`
  const hungerPoor = poor.flatMap((w) => (w.hunger === null ? [] : [w.hunger]))
  const hungerGood = good.flatMap((w) => (w.hunger === null ? [] : [w.hunger]))
  if (hungerPoor.length >= MIN_WEEKS && hungerGood.length >= MIN_WEEKS && avg(hungerGood) - avg(hungerPoor) >= MIN_GAP)
    return {
      what: 'hunger',
      text: 'In weeks you sleep badly, you feel hungrier.',
      tip: 'Poor sleep makes hunger stronger. A good night can make eating less easier.',
      basis,
    }
  if (avg(good.map((w) => w.diet)) - avg(poor.map((w) => w.diet)) >= MIN_GAP)
    return {
      what: 'plan',
      text: 'In weeks you sleep badly, the food plan feels harder.',
      tip: 'Tired people reach for quick snacks. Better sleep helps you follow the plan.',
      basis,
    }
  return null
}
